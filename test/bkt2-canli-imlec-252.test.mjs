// 2.5.2 BKT-2 F2 — canlı kanalın imleci: sessiz ofiste (bu kullanıcıya hiç olay gitmeyen) planlı bağlantı yenilemesi kaldığı yerden sürer (resumed: true),
// ekranlar boşuna eşitlenmez; gerçekten kaçırılmış olabilecek durumda (geçmiş bellekten düştü, sunucu yeniden başladı) eşitleme (resumed: false) aynen.
// Sunucu ucu doğrudan (createEventHub; sahte istek / yanıt) — tarayıcı ucu test/e2e/senaryo-bkt2-canli-252.mjs.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createEventHub } from "../server/lib/events.mjs";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// Sahte bağlantı: yazılan çerçeveler (id, event, data) toplanır.
function fakeConnection() {
  const chunks = [];
  const res = {
    writableLength: 0,
    writeHead() {},
    flushHeaders() {},
    write(chunk) {
      chunks.push(String(chunk));
      return true;
    },
    end() {},
    on() {},
  };
  const req = { on() {} };
  const frames = () =>
    chunks
      .join("")
      .split("\n\n")
      .map(frame => ({ type: /^event: (.+)$/m.exec(frame)?.[1] || null, id: /^id: (.+)$/m.exec(frame)?.[1] || null, data: /^data: (.+)$/m.exec(frame)?.[1] || null }))
      .filter(frame => frame.type);
  return { req, res, frames };
}

function open(hub, userId, lastEventId = null) {
  const conn = fakeConnection();
  hub.connect(conn.req, conn.res, { userId, tokenHash: `t-${userId}`, hello: {}, lastEventId });
  const frames = conn.frames();
  const hello = frames.find(frame => frame.type === "hello");
  const cursor = frames.filter(frame => frame.type === "cursor").at(-1) || null;
  return { conn, frames, resumed: hello ? JSON.parse(hello.data).resumed : null, cursor };
}

describe("2.5.2 BKT-2 F2: canlı kanal imleci", () => {
  it("ilk bağlanışta hello'dan sonra kimlikli imleç gelir; sessiz ofiste imleçle yeniden bağlanma kaldığı yerden sürer (eşitleme yok)", () => {
    const hub = createEventHub({ maxAgeMs: 3_600_000, pingMs: 3_600_000 });
    try {
      const first = open(hub, "a");
      assert.equal(first.resumed, false, "ilk bağlanış: kaçırılan bilinmez (ilk yükleme)");
      assert.ok(first.cursor, `imleç çerçevesi yok: ${JSON.stringify(first.frames.map(frame => frame.type))}`);
      assert.match(first.cursor.id, /^[0-9a-f]+\.0$/, `imleç kimliği: ${first.cursor.id}`);
      const types = first.frames.map(frame => frame.type);
      assert.ok(types.indexOf("cursor") > types.indexOf("hello"), `imleç hello'dan sonra: ${types.join(", ")}`);
      // Sessiz ofis: 3 planlı yenileme (5 dk'da bir) — her biri kaldığı yerden.
      let last = first.cursor.id;
      for (let round = 1; round <= 3; round += 1) {
        const again = open(hub, "a", last);
        assert.equal(again.resumed, true, `yenileme ${round}: resumed`);
        assert.equal(again.frames.filter(frame => frame.type !== "hello" && frame.type !== "cursor").length, 0, `yenileme ${round}: yeniden gönderilen olay yok`);
        last = again.cursor.id;
      }
    } finally {
      hub.stop();
    }
  });

  it("başka kullanıcıya giden olaylar sırayı ilerletse de imleçle yeniden bağlanma kaldığı yerden sürer; bu kullanıcıya giden kaçırılmış olay yeniden gelir", () => {
    const hub = createEventHub({ maxAgeMs: 3_600_000, pingMs: 3_600_000 });
    try {
      const first = open(hub, "a");
      hub.publish("chat.message", { n: 1 }, { users: ["b"] });
      hub.publish("chat.message", { n: 2 }, { users: ["b"] });
      const quiet = open(hub, "a", first.cursor.id);
      assert.equal(quiet.resumed, true, "yalnız b'ye giden olaylar: a için kaçırılan yok");
      assert.equal(quiet.frames.filter(frame => frame.type === "chat.message").length, 0);
      assert.match(quiet.cursor.id, /\.2$/, `imleç sırayı izler: ${quiet.cursor.id}`);
      // a kopukken a'ya giden kayıt → yeniden bağlanınca gelir (resumed + yeniden gönderim), imleç ondan sonra.
      hub.publish("workspace.changed", { kind: "records" });
      const back = open(hub, "a", quiet.cursor.id);
      assert.equal(back.resumed, true);
      const types = back.frames.map(frame => frame.type);
      assert.deepEqual(types, ["hello", "workspace.changed", "cursor"], `çerçeve sırası: ${types.join(", ")}`);
      assert.match(back.cursor.id, /\.3$/);
    } finally {
      hub.stop();
    }
  });

  // Eski kodda da yeşil (imleçten bağımsız: son alınan kimlik bir veri olayından okunur) — düzeltme bu yolu daraltmadı.
  it("gerçekten kaçırılmış olabilecek durum eşitlenir: geçmiş bellekten düştü ya da sunucu yeniden başladı", async () => {
    const hub = createEventHub({ maxAgeMs: 3_600_000, pingMs: 3_600_000, replayMs: 40 });
    try {
      const first = open(hub, "a");
      hub.publish("workspace.changed", { kind: "records" });
      const seen = first.conn.frames().find(frame => frame.type === "workspace.changed");
      assert.ok(seen?.id, "a, bağlıyken olayı aldı");
      hub.publish("workspace.changed", { kind: "records" }); // a koptuktan sonraki olay
      await sleep(80); // geçmiş süresi (40 ms) doldu: aradaki olay artık yeniden gönderilemez
      const late = open(hub, "a", seen.id);
      assert.equal(late.resumed, false, "kaçırılan olay bellekte yok → eşitleme");
    } finally {
      hub.stop();
    }
    const old = createEventHub({ maxAgeMs: 3_600_000, pingMs: 3_600_000 });
    const fresh = createEventHub({ maxAgeMs: 3_600_000, pingMs: 3_600_000 });
    try {
      const before = open(old, "a");
      old.publish("workspace.changed", { kind: "records" });
      const seen = before.conn.frames().find(frame => frame.type === "workspace.changed");
      const restarted = open(fresh, "a", seen.id);
      assert.equal(restarted.resumed, false, "başka sunucu oturumunun kimliği → eşitleme");
    } finally {
      old.stop();
      fresh.stop();
    }
  });
});
