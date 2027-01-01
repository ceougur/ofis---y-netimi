// 2.5.8 / 20 — Meta'ya sorma sıklığı (KULLANICI KARARI S-258-24 = A: "Meta 'hayır' dedikçe program daha seyrek sorsun, en çok 10 dakikada bir"). Gerçek program + yerel sahte Meta;
// işçinin gerçek uyku kuralı (scheduler.mjs loop: iş yapıldıysa ara, yoksa en çok 30 sn) sahte saatle yürütülür. Üst sınırlar plandaki v2.5.7 ölçümünden (olağan satırlar değişmez).
// Nasıl bozulur: okuma bütünüyle kesilir (şablon Pazarlama olunca fark edilmez) · ret bitince hiç / geç sorulur · sıfırlanmaz · iki okuma (şablon, sınır) birbirini bekletir ·
// Şablonları Denetle'den sonra eski bekleme sürer · internet yokken bekleme uzar, dönünce iş 10 dakika geç sürer.
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { URLS, WABA, startWa } from "./whatsapp-248-ortak.mjs";

const SAAT = 3_600_000;
const DK = 60_000;
const gercekSimdi = Date.now;
afterEach(() => {
  Date.now = gercekSimdi;
});
const RED = { error: { message: "(#200) Permissions error", type: "OAuthException", code: 200 } };
const redde = (c, match) => (c.fake.state.failNext = { sticky: true, match, status: 400, body: RED });

async function ac(secenek = {}) {
  const ag = { yok: false };
  const c = await startWa({
    now: { time: "2026-12-29T09:00:00+03:00", fixed: true },
    fetchImpl: async (...a) => {
      if (ag.yok) throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } });
      return fetch(...a);
    },
    ...secenek,
  });
  c.ag = ag;
  Date.now = () => c.clock.ms(); // işçinin bakım aralığı süreç saatinden
  c.server.app.context.mobileRemote.setPublicUrl("https://oabcdefghijklmnop.destekofis.net");
  // Meta'ya giden isteklerin anı (sahte saatle).
  const asil = c.fake.requests.push.bind(c.fake.requests);
  c.fake.requests.push = girdi => asil(Object.assign(girdi, { an: c.clock.ms() }));
  c.yurut = async (ms, her = null) => {
    const son = c.clock.ms() + ms;
    let bekle = 1000;
    while (c.clock.ms() + bekle <= son) {
      c.clock.advance(bekle);
      await her?.();
      const r = await c.wa.scheduler.runOnce();
      bekle = r.did ? 1000 : Math.max(1000, Math.min(30_000, r.waitMs ?? 30_000));
    }
  };
  c.sablon = (bas = 0) => c.fake.requests.slice(bas).filter(i => i.method === "GET" && i.path === `/${WABA}/message_templates`);
  c.sinir = (bas = 0) => c.fake.requests.slice(bas).filter(i => i.query.fields === "whatsapp_business_manager_messaging_limit");
  c.kisiler = async n => {
    const ids = [];
    for (let i = 1; i <= n; i += 1) ids.push((await c.account(`Uydurma Kişi ${i}`, `0532 111 22 ${String(i).padStart(2, "0")}`, 100)).id);
    return ids;
  };
  c.gonder = async ids => {
    const r = await c.batch({ kind: "statement", ids, preset: "thisMonth" });
    assert.equal(r.status, 200, JSON.stringify(r.data).slice(0, 300));
    return r.data.data;
  };
  c.kapat = async () => {
    Date.now = gercekSimdi;
    await c.close();
  };
  return c;
}
/** Günlük sınır 1, beş kişi: biri gider, dördü yarını bekler. */
async function bekleyenli() {
  const c = await ac();
  assert.equal((await c.api.put(URLS.sending, { dailyCap: 1 })).status, 200);
  await c.gonder(await c.kisiler(5));
  await c.yurut(2 * SAAT);
  assert.deepEqual(c.store.all("SELECT state, COUNT(*) AS n FROM wa_jobs GROUP BY state ORDER BY state").map(r => [r.state, r.n]), [["accepted", 1], ["limited", 4]], "ön koşul: bekleyen iş");
  return c;
}
const araliklar = istekler => istekler.slice(1).map((i, k) => Math.round((i.an - istekler[k].an) / DK));

describe("2.5.8 — Meta'ya sorma sıklığı", () => {
  it("olağan sıklıklar değişmez: ileti yok ≤ 24, üç ileti teslim edilince ≤ 35, günlük sınırda bekleyen iş ≤ 175 çağrı / 24 saat", async () => {
    let c = await ac();
    await c.yurut(24 * SAAT);
    const bos = c.fake.requests.length;
    assert.ok(bos >= 20 && bos <= 24, `ileti yok: ${bos}`);
    await c.kapat();
    c = await ac();
    const ids = await c.kisiler(3);
    let bildirildi = false;
    const bas = c.fake.requests.length;
    await c.gonder(ids);
    await c.yurut(24 * SAAT, async () => {
      if (bildirildi || c.messages().length < 3) return;
      bildirildi = true;
      c.statuses(c.store.all("SELECT wamid FROM wa_jobs").map(r => ({ id: r.wamid, status: "delivered", timestamp: String(Math.floor(c.clock.ms() / 1000)) })));
    });
    assert.ok(bildirildi && c.fake.requests.length - bas <= 35, `teslim edildi: ${c.fake.requests.length - bas}`);
    await c.kapat();
    c = await ac();
    assert.equal((await c.api.put(URLS.sending, { dailyCap: 1 })).status, 200);
    const kisiler = await c.kisiler(5);
    const bas2 = c.fake.requests.length;
    await c.gonder(kisiler);
    await c.yurut(24 * SAAT - DK);
    const n = c.fake.requests.length - bas2;
    assert.ok(n >= 140 && n <= 175, `günlük sınırda bekleyen: ${n}`);
    await c.kapat();
  });

  it("Meta bütün okumaları reddederken: şablon ve sınır okuması 1, 2, 4, 8, sonra 10 dakikada bir; 22 saatte okuma başına en çok 160 (önceden 1.311 ve 961)", async () => {
    const c = await bekleyenli();
    try {
      redde(c, /^GET /);
      const bas = c.fake.requests.length;
      await c.yurut(22 * SAAT);
      const sablon = c.sablon(bas);
      assert.ok(sablon.length > 100 && sablon.length <= 160, `şablon okuması ${sablon.length}`);
      assert.deepEqual(araliklar(sablon).slice(0, 8), [1, 2, 4, 8, 10, 10, 10, 10]);
      const sinir = c.sinir(bas);
      assert.ok(sinir.length > 60 && sinir.length <= 160, `sınır okuması ${sinir.length}`);
      assert.deepEqual(araliklar(sinir).slice(0, 6), [1, 2, 4, 8, 10, 10]);
      assert.equal(c.store.get("SELECT state FROM wa_batches").state, "running", "iş duraklamaz, kaybolmaz");
    } finally {
      await c.kapat();
    }
  });

  it("ret kalkınca en geç 10 dakikada sürer ve bekleme sıfırlanır; şablon o sırada Pazarlama olduysa toplu iş duraklar", async () => {
    const c = await bekleyenli();
    try {
      redde(c, /^GET .*message_templates/);
      await c.yurut(3 * SAAT);
      c.fake.state.failNext = null;
      let bas = c.fake.requests.length;
      await c.yurut(10 * DK + 30_000);
      assert.equal(c.sablon(bas).length, 1, "en geç 10 dakikada taze okuma");
      redde(c, /^GET .*message_templates/);
      bas = c.fake.requests.length;
      await c.yurut(16 * DK);
      assert.deepEqual(araliklar(c.sablon(bas)).slice(0, 2), [1, 2], "başarılı okuma beklemeyi sıfırladı");
      c.fake.state.failNext = null;
      c.fake.state.templates.find(t => t.name === "destekofis_ekstre").category = "MARKETING";
      await c.yurut(11 * DK);
      assert.equal(c.store.get("SELECT state FROM wa_batches").state, "paused", "Pazarlama'ya dönen şablon fark edildi");
      assert.equal(c.messageRequests().length, 1, "ikinci ileti gitmedi");
    } finally {
      await c.kapat();
    }
  });

  it("Şablonları Denetle beklemeyi kaldırır: ret kalktıktan hemen sonra Denetle → işçi bir sonraki turda taze okur", async () => {
    const c = await bekleyenli();
    try {
      redde(c, /^GET .*message_templates/);
      await c.yurut(2 * SAAT);
      c.fake.state.failNext = null;
      const bas = c.fake.requests.length;
      c.wa.scheduler.forgetTemplates(WABA);
      await c.yurut(DK);
      assert.equal(c.sablon(bas).length, 1);
    } finally {
      await c.kapat();
    }
  });

  it("internet yokken bekleme uzamaz: bağlantı dönünce şablon en geç 1,5 dakikada okunur", async () => {
    const c = await bekleyenli();
    try {
      c.ag.yok = true;
      await c.yurut(3 * SAAT);
      c.ag.yok = false;
      const bas = c.fake.requests.length;
      await c.yurut(90_000);
      assert.equal(c.sablon(bas).length, 1);
    } finally {
      await c.kapat();
    }
  });

  it("teslim bekleyen, süresi 1 saatlik şablon okunamıyorken (bakım turu): 24 saatte en çok 160 okuma, Süresi Doldu yazılmaz; ret kalkınca en geç 11 dakikada yazılır", async () => {
    const c = await ac();
    try {
      c.fake.state.templates.find(t => t.name === "destekofis_ekstre").message_send_ttl_seconds = 3600;
      await c.gonder(await c.kisiler(3));
      await c.yurut(10 * DK);
      c.statuses([{ id: c.store.get("SELECT wamid FROM wa_jobs LIMIT 1").wamid, status: "sent", timestamp: String(Math.floor(c.clock.ms() / 1000)) }]);
      redde(c, /^GET .*message_templates/);
      const bas = c.fake.requests.length;
      await c.yurut(24 * SAAT);
      const n = c.sablon(bas).length;
      assert.ok(n > 100 && n <= 160, `okuma ${n}`);
      assert.equal(c.store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE state = 'expired'").n, 0, "okunamayan şablonla Süresi Doldu yazılmaz");
      c.fake.state.failNext = null;
      await c.yurut(11 * DK);
      assert.equal(c.store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE state = 'expired'").n, 3);
    } finally {
      await c.kapat();
    }
  });
});
