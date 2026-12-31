// 2.5.8 (KULLANICI KARARI S-258-23 = A, WhatsApp yarısı): gönderim kaydının dosyası bozulunca program açılır, yalnız gönderim kapalıdır ve nedeni yazar; yönetici tek
// düğmeyle (Bozuk Kaydı Kenara Al) açar; kimseye ikinci ileti gitmez. Beklenen sayılar karardan ve testin girdiği veriden: Ali almıştı (1), Veli'ninki yarım kalmıştı.
// Hangi yanlış kod geçemez: boş kayıtla sessizce süren ("bozukken giden 0"), kenara alınca yarım işi kendiliğinden süren ("Veli'ye gitmez"), önceki gönderimi unutan ("Ali").
import assert from "node:assert/strict";
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, describe, it } from "node:test";
import { ADMIN_PASSWORD, createUser } from "./helpers.mjs";
import { PNID, startWa, TOKEN, URLS, WABA } from "./whatsapp-248-ortak.mjs";

const FILE = "whatsapp-gonderim.sqlite";
const ASIDE = "/api/admin/whatsapp/set-aside";
const STATUS = "/api/workspace/whatsapp/sending-status";
const quiet = { info() {}, warn() {}, debug() {}, error() {} };
const G = ids => ({ kind: "statement", preset: "thisMonth", ids });
const roots = [];
const openServers = new Set();
const down = async server => (openServers.delete(server) ? server.close() : null);
after(async () => {
  for (const item of [...openServers]) await down(item); // yarıda kalan hücre açık sunucu bırakmaz
  roots.forEach(dir => rmSync(dir, { recursive: true, force: true }));
});

const clearTails = file => ["-wal", "-shm"].forEach(tail => rmSync(file + tail, { force: true }));
const WHOLE = file => writeFileSync(file, Buffer.alloc(8192, 0x41));
// Yalnız gönderim talepleri tablosunun sayfası bozuk: dosya açılır, şema okunur; bozukluk ilk okumada (arka planda) çıkardı.
const PAGE = file => {
  const db = new DatabaseSync(`${file}.saglam`, { readOnly: true });
  const root = db.prepare("SELECT rootpage FROM sqlite_master WHERE name = 'claims'").get().rootpage;
  const size = db.prepare("PRAGMA page_size").get().page_size;
  db.close();
  const bytes = readFileSync(file);
  bytes.fill(0x41, (root - 1) * size, root * size);
  writeFileSync(file, bytes);
};

/** Ali almış, Veli'nin işi yarım, Can hiç; program kapanır, dosya bozulur ve program yeniden açılır. */
async function broken(damage = WHOLE, { prepare = null, ...extra } = {}) {
  const dataDir = mkdtempSync(path.join(tmpdir(), "wa-bozuk-"));
  roots.push(dataDir);
  const open = async options => {
    const ctx = await startWa({ dataDir, dbPath: path.join(dataDir, "d.sqlite"), backupDir: path.join(dataDir, "yedek"), log: quiet, ...extra, ...options });
    openServers.add(ctx.server);
    if (!options.fake) openServers.add(ctx.fake);
    return ctx;
  };
  let ctx = await open({});
  const ids = {};
  for (const [name, phone] of [["ali", "0500 111 22 33"], ["veli", "0500 111 22 44"], ["can", "0500 111 22 55"]]) ids[name] = (await ctx.account(name, phone, 500)).id;
  assert.equal((await ctx.batch(G([ids.ali]))).status, 200);
  await ctx.drain();
  assert.equal(ctx.messages().length, 1, "Ali'ye bir ileti");
  const half = await ctx.batch(G([ids.veli]));
  assert.equal(half.status, 200);
  await prepare?.(ctx);
  const { fake } = ctx;
  await down(ctx.server);
  const file = path.join(dataDir, FILE);
  copyFileSync(file, `${file}.saglam`);
  clearTails(file);
  damage(file);
  const bytes = readFileSync(file);
  const reopen = () => open({ fake, connect: false, ack: false, office: null });
  ctx = await reopen();
  return { ctx, ids, fake, file, dataDir, bytes, reopen, close: async c => (await down(c.server), await down(fake)) };
}

describe("WhatsApp gönderim kaydı bozuksa (S-258-23 = A)", () => {
  for (const [ad, damage] of [["dosya baştan sona bozuk", WHOLE], ["dosyanın yalnız bir sayfası bozuk", PAGE]]) {
    it(`${ad}: program açılır, gönderim kapalı ve nedeni yazar; Bozuk Kaydı Kenara Al açar; Ali'ye ikinci ileti gitmez, Veli'nin yarım işi kendiliğinden sürmez`, async () => {
      const o = await broken(damage);
      const { ctx, ids } = o;
      assert.equal((await ctx.api.get("/api/workspace/accounts")).status, 200, "cari listesi açılır");
      const NEDEN = /gönderim kaydı okunamıyor.*bozulmuş.*gönderim kapalı.*Bozuk Kaydı Kenara Al/;
      assert.match((await ctx.api.get(URLS.conn)).data.data.recordBroken, NEDEN);
      const status = (await ctx.api.get(STATUS)).data.data;
      assert.match(status.linkBlock, NEDEN);
      assert.equal(status.stats, null, "sayı bilinmiyorken 0 yazılmaz");
      assert.equal((await ctx.api.get(URLS.stats)).status, 409);
      assert.match((await ctx.api.post(URLS.preview, G([ids.can]))).data.data.startBlock.message, NEDEN);
      const refused = await ctx.batch(G([ids.can]));
      assert.equal(refused.status, 409);
      assert.match(refused.data.error, NEDEN);
      const list = (await ctx.api.get(URLS.batches)).data.data;
      const half = list.find(item => item.state !== "done");
      assert.equal(half.state, "running", "yarım iş kapatılmaz (dosya düzelirse sürer)");
      assert.match(half.lockNote, NEDEN);
      await ctx.drain();
      assert.equal(ctx.messages().length, 1, "bozukken giden 0");
      assert.deepEqual(readFileSync(o.file), o.bytes, "bozuk dosyaya dokunulmaz");

      const aside = await ctx.api.post(ASIDE, {});
      assert.equal(aside.status, 200, JSON.stringify(aside.data));
      assert.equal(aside.data.data.recordBroken, undefined);
      const saved = readdirSync(o.dataDir).filter(name => name.startsWith(`${FILE}.bozuk-`) && !/-(wal|shm)$/.test(name));
      assert.equal(saved.length, 1);
      assert.deepEqual(readFileSync(path.join(o.dataDir, saved[0])), o.bytes, "bozuk dosya aynen saklanır");
      await ctx.drain();
      assert.equal(ctx.messages().length, 1, "Veli'nin yarım işi kendiliğinden gitmez");
      const again = await ctx.batch(G([ids.ali]));
      assert.equal(again.status, 400, "Ali almıştı");
      assert.match(again.data.error, /Daha Önce Gönderildi/);
      await ctx.drain();
      assert.equal(ctx.messages().length, 1);
      for (const name of ["veli", "can"]) assert.equal((await ctx.batch(G([ids[name]]))).status, 200, name);
      await ctx.drain();
      assert.deepEqual(ctx.messages().map(item => item.to).sort(), ["+905001112233", "+905001112244", "+905001112255"], "herkese birer");
      assert.equal((await ctx.api.get(URLS.stats)).data.data.accepted, 2, "yeni kayıt yalnız kendi gönderdiğini sayar");
      assert.equal((await ctx.api.post(ASIDE, {})).status, 200, "ikinci basış zararsız");
      assert.equal(readdirSync(o.dataDir).filter(name => name.includes(".bozuk-")).length, 1);
      assert.equal(ctx.store.all("SELECT 1 FROM audit_events WHERE type = 'whatsapp.ledger.set_aside'").length, 1);
      await down(ctx.server);
      const next = await o.reopen();
      assert.equal((await next.api.get(URLS.conn)).data.data.recordBroken, undefined, "sonraki açılış olağan");
      await next.drain();
      assert.equal(next.messages().length, 3);
      await o.close(next);
    });
  }

  it("dosya düzelirse (sağlam kopya geri konur) yarım iş kaldığı yerden sürer: Veli'ye bir, Ali'ye ikinci ileti yok", async () => {
    const o = await broken();
    await o.ctx.drain();
    await down(o.ctx.server);
    clearTails(o.file);
    copyFileSync(`${o.file}.saglam`, o.file);
    const ctx = await o.reopen();
    await ctx.drain();
    assert.deepEqual(ctx.messages().map(item => item.to), ["+905001112233", "+905001112244"]);
    assert.equal((await ctx.batch(G([o.ids.ali]))).status, 400);
    await o.close(ctx);
  });

  it("KVKK silme talebi ve yedekten geri yükleme bozukken de çalışır; kenara alınınca geri yüklenen yarım iş canlanmaz, silinen kişinin bekleyen işi kalmaz", async () => {
    let backup = "";
    const o = await broken(WHOLE, {
      prepare: async ctx => {
        const company = (await ctx.api.get("/api/companies")).data.data.companies[0];
        const made = await ctx.api.post("/api/admin/backups", { scope: "one", companyId: company.id });
        assert.equal(made.status, 200, JSON.stringify(made.data));
        backup = made.data.data.backups[0].name;
      },
    });
    const { ids } = o;
    const company = (await o.ctx.api.get("/api/companies")).data.data.companies[0];
    const restored = await o.ctx.api.post("/api/admin/backups/restore", { name: backup, company: company.id, confirm: company.code, password: ADMIN_PASSWORD });
    assert.equal(restored.status, 200, JSON.stringify(restored.data));
    assert.equal(restored.data.data.staged, true);
    await down(o.ctx.server);
    const ctx = await o.reopen(); // hazırlanan yedek açılışta uygulanır; kayıt hâlâ bozuk
    assert.ok(ctx.wa.ledger.broken);
    const erased = await ctx.api.post("/api/workspace/whatsapp/kvkk-erase", { accountId: ids.can, confirm: true });
    assert.ok([200, 409].includes(erased.status), JSON.stringify(erased.data));
    const veli = await ctx.api.post("/api/workspace/whatsapp/kvkk-erase", { accountId: ids.veli, confirm: true });
    assert.equal(veli.status, 200, JSON.stringify(veli.data));
    assert.equal((await ctx.api.post(ASIDE, {})).status, 200);
    await ctx.drain();
    assert.equal(ctx.messages().length, 1);
    assert.equal(ctx.store.get("SELECT COUNT(*) AS n FROM wa_jobs WHERE account_id = ? AND state IN ('pending', 'preparing', 'sending')", ids.veli).n, 0);
    assert.equal((await ctx.batch(G([ids.ali]))).status, 400, "yedekten önce almış kişi yine tanınır");
    await o.close(ctx);
  });

  it("iki şirket: ikincisi de açılır ve göndermez; ikinciden basılınca ikisi de açılır, ikisinin yarım işi de kendiliğinden sürmez", async () => {
    let q = "";
    const o = await broken(WHOLE, {
      maxCompanies: 2,
      prepare: async ctx => {
        const good = async promise => (res => (assert.equal(res.status, 200, JSON.stringify(res.data)), res.data.data))(await promise);
        const made = await good(ctx.api.post("/api/companies", { name: "Deneme Şirketi", select: false }));
        q = `?hofCompany=${encodeURIComponent((made.company || made).id)}`;
        await good(ctx.api.put(URLS.conn + q, { phoneNumberId: PNID, wabaId: WABA, token: TOKEN }));
        await good(ctx.api.put(URLS.ack + q, { ack: true }));
        const id = (await good(ctx.api.post(`/api/workspace/accounts${q}`, { name: "Burak", phone: "0500 111 22 66", openingBalance: "800" }))).id;
        await good(ctx.api.post(URLS.batches + q, G([id])));
      },
    });
    const { ctx } = o;
    const second = async () => (await ctx.api.get(URLS.batches + q)).data.data[0];
    assert.match((await second()).lockNote, /gönderim kapalı/);
    await ctx.drain();
    assert.equal(ctx.messages().length, 1);
    assert.equal((await ctx.api.post(ASIDE + q, {})).status, 200);
    assert.equal((await ctx.api.get(URLS.conn)).data.data.recordBroken, undefined, "birinci şirkette de açıldı");
    assert.equal((await second()).state, "stopped", "ikincinin yarım işi durdu");
    await ctx.drain();
    assert.equal(ctx.messages().length, 1);
    await o.close(ctx);
  });

  it("kenara alınan kayıt (içinde telefonlar var) bir takvim yılı sonra kendiliğinden silinir; daha yenisi, adı değiştirilmiş kopya ve programın kaydı kalır", async () => {
    const wa = await startWa({ log: quiet });
    openServers.add(wa.server).add(wa.fake);
    const dir = path.dirname(wa.wa.ledger.file);
    const old = "2025-11-03T06-00-00-000Z"; // programın saati 03.11.2026 09.00 (İstanbul): tam bir yıl
    const young = "2025-11-03T06-00-00-001Z";
    const names = ["", "-wal", "-shm"].map(tail => `${FILE}.bozuk-${old}${tail}`);
    const keep = [`${FILE}.bozuk-${young}`, `${FILE}.bozuk-yedegim`, `einvoice-kullanim.sqlite.bozuk-${old}`];
    for (const name of [...names, ...keep]) writeFileSync(path.join(dir, name), "x");
    await wa.drain();
    const left = readdirSync(dir).filter(name => name.includes(".bozuk-"));
    assert.deepEqual(left.sort(), [...keep].sort());
    assert.ok(existsSync(path.join(dir, FILE)));
    await down(wa.server);
    await down(wa.fake);
  });

  it("programın kendi kenara aldığı kayıt da bir yıl sonra silinir, bir gün önce durur", async () => {
    const o = await broken();
    assert.equal((await o.ctx.api.post(ASIDE, {})).status, 200);
    const asides = () => readdirSync(o.dataDir).filter(name => name.includes(".bozuk-")).length;
    await down(o.ctx.server);
    const year = days => new Date(Date.now() + (365 + days) * 86_400_000).toISOString();
    for (const [days, count] of [[-1, 1], [2, 0]]) {
      const ctx = await startWa({ dataDir: o.dataDir, dbPath: path.join(o.dataDir, "d.sqlite"), backupDir: path.join(o.dataDir, "yedek"), log: quiet, fake: o.fake, connect: false, ack: false, office: null, now: { time: year(days), fixed: true } });
      openServers.add(ctx.server);
      await ctx.wa.scheduler.maintain();
      assert.equal(asides(), count, `${days} gün`);
      await down(ctx.server);
    }
    await down(o.fake);
  });

  it("yetkisiz kullanıcı kenara alamaz; bozuk değilken düğme ucu dosyaya dokunmaz", async () => {
    const o = await broken();
    const staff = await createUser(o.ctx.server, o.ctx.api, { username: "personel1", role: "personel" });
    assert.equal((await staff.post(ASIDE, {})).status, 403);
    assert.ok(o.ctx.wa.ledger.broken);
    await o.close(o.ctx);
    const saglam = await startWa({ log: quiet });
    assert.equal((await saglam.api.post(ASIDE, {})).status, 200);
    assert.equal(readdirSync(path.dirname(saglam.wa.ledger.file)).filter(name => name.includes(".bozuk-")).length, 0);
    await saglam.close();
  });

  it("kilitli dosya bozuk sayılmaz: program bugünkü gibi açılmaz, dosya yerinde kalır", async () => {
    const { openWaLedger } = await import("../server/lib/whatsapp/defter.mjs");
    const dir = mkdtempSync(path.join(tmpdir(), "wa-kilit-"));
    roots.push(dir);
    openWaLedger({ dir, log: quiet }).close();
    const other = new DatabaseSync(path.join(dir, FILE));
    other.exec("PRAGMA locking_mode = EXCLUSIVE; BEGIN EXCLUSIVE;");
    try {
      assert.throws(() => openWaLedger({ dir, log: quiet }), error => /locked/i.test(error.message));
    } finally {
      other.exec("ROLLBACK");
      other.close();
    }
    assert.ok(existsSync(path.join(dir, FILE)));
    const ledger = openWaLedger({ dir, log: quiet });
    assert.ok(!ledger.broken);
    ledger.close();
  });
});
