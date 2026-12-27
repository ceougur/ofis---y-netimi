// 2.5.7 K1 — Hata Kaydı: beklenmeyen program hatası (500) ve reddedilen silme şirketin kendi dosyasına yazılır; aynı hata sayaç artırır; en çok 1 MB, eskisi düşer; gövde / parola / anahtar yazılmaz;
// yazılamazsa asıl isteğin yanıtı değişmez. Disk dolu ve kilitli dosyada kullanıcı Türkçe nedeni görür (B15).
// ESKİ KODDA (v2.5.6) KIRMIZI: error_log tablosu yok; disk dolunca yanıt "Sunucu işlemi tamamlayamadı."; lib/error-log.mjs yok.
// DERS 59 — HANGİ YANLIŞ KOD GEÇERDİ? Her hatayı yeni satır yazan: sayaç 3 beklenir. En yeniyi düşüren: sınırda son hata ve sayacı artan eski hata durur. İletiyi ham yazan: parola ve anahtar taraması.
// Düzeltme turu (K1 ilk hâli 26cc7bea3'te KIRMIZI): POST ile silen uçların bir kısmını ve DELETE'in 400'ünü atlayan; retleri program hatasıyla aynı sırada düşüren; yinelenen hatada kişiyi yenileyip
// kayıt numarasını eskide bırakan; toplu kaydetmede ve zamanlanmış işlerde hatayı yalnız sunucu günlüğüne yazan.
// Hata yazımı işlemin içinde kalan: tetikleyicili hata tablosu bozukken yanıt aynı kalır. Bütün 409'ları ret sayan: "yine de" sorusu ve silme olmayan ret satır açmaz.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { createApp } from "../server/app.mjs";
import { createStore } from "../server/lib/db.mjs";
import { HttpError } from "../server/lib/http.mjs";
import { runMigrations } from "../server/lib/migrations.mjs";
import { ADMIN_PASSWORD, createUser, loginAdmin, startTestServer } from "./helpers.mjs";

// Eski kodda dosya yoktur: içe aktarma bütün dosyayı değil yalnız saf sınamaları düşürsün.
const { DELETE_ROUTES, ERROR_LOG_MAX_BYTES, createErrorLog, placeOf, scrubMessage, screenOf } = await import("../server/lib/error-log.mjs").catch(() => ({}));
const W = "/api/workspace";
const must = async (ad, promise) => {
  const response = await promise;
  assert.equal(response.status, 200, `${ad}: ${JSON.stringify(response.data)?.slice(0, 400)}`);
  return response.data.data;
};

describe("2.5.7 K1 — Hata Kaydı (kendi başına)", () => {
  const kur = (extra = {}) => {
    const store = createStore(new DatabaseSync(":memory:"));
    runMigrations(store);
    let an = Date.parse("2026-12-26T10:00:00Z");
    const kayit = createErrorLog(store, { now: () => new Date((an += 1000)), version: "9.9.9", ...extra });
    return { store, kayit, satirlar: () => store.all("SELECT * FROM error_log ORDER BY last_at") };
  };
  const hata = (ileti, yer = "routes/x.mjs:10") => Object.assign(new Error(ileti), { stack: `Error: ${ileti}\n    at f (file:///C:/Program%20Files/DestekOfis/app/server/${yer}:5)\n    at g (node:internal:1:1)` });

  it("aynı hata (yalnız sayıları ve kimlikleri farklı) sayacı artırır; başka yer başka satır; ilk ve son zaman ayrı", () => {
    const { kayit, satirlar } = kur();
    for (const n of [1, 2, 3]) assert.equal(kayit.record(hata(`satır ${n} okunamadı`), { method: "GET", route: "/api/workspace/cash" }), true);
    kayit.record(hata("satır 4 okunamadı", "lib/y.mjs:7"), { method: "GET", route: "/api/workspace/cash" });
    const rows = satirlar();
    assert.deepEqual(rows.map(row => [row.count, row.place, row.message]), [[3, "routes/x.mjs:10", "satır 3 okunamadı"], [1, "lib/y.mjs:7", "satır 4 okunamadı"]]);
    assert.ok(rows[0].first_at < rows[0].last_at);
    assert.deepEqual([rows[0].status, rows[0].kind, rows[0].version], [500, "error", "9.9.9"]);
  });

  it("sınır: toplam en çok 1 MB; en eski görülen düşer, yinelenen eski hata ve en yenisi kalır", () => {
    assert.equal(ERROR_LOG_MAX_BYTES, 1_048_576);
    const { store, kayit, satirlar } = kur({ maxBytes: 20_000 });
    const yaz = harf => kayit.record(hata(`${harf} ${"uzun ileti ".repeat(20)}`, `routes/${harf}.mjs:1`), { method: "GET", route: `/api/workspace/${harf}` });
    const adlar = Array.from({ length: 80 }, (_, k) => String.fromCharCode(97 + (k % 26)) + String.fromCharCode(97 + Math.floor(k / 26)));
    for (const [k, ad] of adlar.entries()) {
      yaz(ad);
      if (k % 10 === 9) yaz(adlar[0]);
      assert.ok(store.get("SELECT SUM(bytes) AS n FROM error_log").n <= 20_000);
    }
    const kalan = satirlar().map(row => row.route.split("/").at(-1));
    assert.ok(kalan.length > 10 && kalan.length < 80, String(kalan.length));
    assert.ok(kalan.includes(adlar[0]) && kalan.includes(adlar.at(-1)) && !kalan.includes(adlar[1]), kalan.join());
    assert.deepEqual(satirlar().find(row => row.route.endsWith(`/${adlar[0]}`)).count, 9);
    // Tahmin edilen boy gerçeğin altında kalmaz (dizinler dahil sayfa boyu üst sınırı).
    const metin = store.all("SELECT * FROM error_log").reduce((sum, row) => sum + Buffer.byteLength(Object.values(row).join("")), 0);
    assert.ok(store.get("SELECT SUM(bytes) AS n FROM error_log").n >= metin);
  });

  it("parola, anahtar, belirteç, istek parçası iletiden silinir; yığından yalnız sunucu dosyası ve satırı alınır", () => {
    for (const [ham, yasak] of [
      ['girişte parola: "Gizli-2026!" yanlış', "Gizli-2026"], ["password=abc123 hatalı", "abc123"], ["Authorization: Bearer eyJhbGciOi.abc.def", "eyJhbGciOi"], ["api_key=XK-99, sonra", "XK-99"],
      ["anahtar EAAG0123456789abcdef0123456789abcdef0123 geçersiz", "EAAG0123"], [`Unexpected token 'A', "Ayşe Yılmaz 0500 111 22 33" is not valid JSON`, "Ayşe"],
    ]) assert.ok(!scrubMessage(ham).includes(yasak), scrubMessage(ham));
    assert.equal(scrubMessage("UNIQUE constraint failed: accounts.name"), "UNIQUE constraint failed: accounts.name");
    assert.equal(placeOf(hata("Ayşe")), "routes/x.mjs:10");
    assert.deepEqual(["/api/workspace/invoices/:id", "/api/workspace/cheques/:id", "/api/admin/users/:id", "/api/x", ""].map(screenOf), ["Faturalar", "Çek / Senet", "Yönetim", "Program", "Program"]);
  });

  it("yinelenen hatada kişi, ileti ve kayıt numarası birlikte SON görülenindir", () => {
    const { kayit, satirlar } = kur();
    kayit.record(hata("belge 1"), { user: { id: "u1", display_name: "Bir" }, method: "PUT", route: "/api/workspace/invoices/:id", entity: "belge-1" });
    kayit.record(hata("belge 2"), { user: { id: "u2", display_name: "İki" }, method: "PUT", route: "/api/workspace/invoices/:id", entity: "belge-2" });
    assert.deepEqual(satirlar().map(row => [row.count, row.actor_name, row.message, row.entity_id]), [[2, "İki", "belge 2", "belge-2"]]);
  });

  it("ret seli program hatasını düşürmez: sınırda önce reddedilen silmeler gider", () => {
    const { store, kayit, satirlar } = kur({ maxBytes: 12_000 });
    kayit.record(hata("ilk program hatası"), { method: "POST", route: "/api/workspace/invoices" });
    for (let k = 0; k < 120; k += 1) kayit.record(new HttpError(409, "Faturanın iade faturası var.", { code: "invoice-has-returns" }), { user: { id: "u1", display_name: "Bir" }, method: "POST", route: "/api/workspace/invoices/bulk-delete", entity: `fatura-${k}` });
    const rows = satirlar();
    assert.ok(rows.length > 10 && rows.length < 120, String(rows.length));
    assert.deepEqual([rows.filter(row => row.kind === "error").length, rows.at(-1).entity_id], [1, "fatura-119"]);
    assert.ok(store.get("SELECT SUM(bytes) AS n FROM error_log").n <= 12_000);
    // Yer yalnız program hatalarıyla dolarsa sınır yine tutar.
    for (let k = 0; k < 80; k += 1) kayit.record(hata("uzun ileti ".repeat(20), `routes/z${k}.mjs:1`), { method: "GET", route: "/api/workspace/cash" });
    assert.ok(store.get("SELECT SUM(bytes) AS n FROM error_log").n <= 12_000);
  });

  it("zamanlanmış yedeğin hatası işin adıyla yazılır; yedek alınabilen şirket satır açmaz", async () => {
    const { runDueBackups } = await import("../server/lib/backup.mjs");
    const { kayit, satirlar } = kur();
    const yok = path.join(process.cwd(), "olmayan-yedek-klasoru");
    const targets = () => [{ backupDir: yok, label: "001 · Bir", code: "001", run: () => ({ name: "tamam" }) }, { backupDir: yok, label: "002 · İki", code: "002", run: () => { throw Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" }); } }];
    const sonuc = runDueBackups({ targets, intervalHours: 6, log: null, onError: (error, target) => kayit.recordJob(`Zamanlanmış yedek (${target.code})`, error) });
    assert.equal(sonuc.length, 1);
    const [satir, ...oteki] = satirlar();
    assert.deepEqual([oteki.length, satir.kind, satir.actor_name, satir.code, screenOf(satir.route, satir.method)], [0, "error", "Sistem", "ENOSPC", "Zamanlanmış yedek (002)"]);
  });

  it("ret yalnız silme isteğinde; 'yine de' sorusu, 404 ve POST'un 400'ü satır açmaz; ret kişi ve belge başına sayılır", () => {
    const { kayit, satirlar } = kur();
    const sil = (error, entity = "a", user = { id: "u1", display_name: "Bir" }) => kayit.record(error, { user, method: "DELETE", route: "/api/workspace/accounts/:id", entity });
    const ret = () => new HttpError(409, "Carinin hareketi var.");
    assert.deepEqual([sil(ret()), sil(ret()), sil(ret(), "b"), sil(ret(), "a", { id: "u2", display_name: "İki" })], [true, true, true, true]);
    assert.deepEqual([sil(new HttpError(409, "?", { code: "cash-negative" })), sil(new HttpError(404, "yok")), kayit.record(new HttpError(400, "eksik"), { method: "POST", route: "/api/workspace/deleted" }), kayit.record(ret(), { method: "PUT", route: "/api/workspace/accounts/:id" })], [false, false, false, false]);
    assert.deepEqual(satirlar().map(row => [row.kind, row.actor_name, row.entity_id, row.count]).sort(), [["refused", "Bir", "a", 2], ["refused", "Bir", "b", 1], ["refused", "İki", "a", 1]].sort());
  });

  it("yazılamayan yerde hata vermez: yazma kapısı, açık işlem, tablosuz eski dosya, bozuk yazım", () => {
    const { store, kayit, satirlar } = kur();
    assert.equal(createErrorLog(store, { canWrite: () => false }).record(hata("x")), false);
    store.tx(() => assert.equal(kayit.record(hata("x")), false));
    store.exec("CREATE TRIGGER bozuk BEFORE INSERT ON error_log BEGIN SELECT RAISE(ABORT, 'database or disk is full'); END");
    assert.equal(kayit.record(hata("x")), false);
    assert.equal(satirlar().length, 0);
    assert.equal(createErrorLog(createStore(new DatabaseSync(":memory:"))).record(hata("x")), false);
  });
});

describe("2.5.7 K1 — Hata Kaydı (program çalışırken)", () => {
  let server;
  let admin;
  let store;
  let cari;
  const kasa = (extra = {}) => ({ kind: "in", amount: "10", date: "2026-12-20", description: "Uydurma giriş", similarOk: true, ...extra });
  before(async () => {
    server = await startTestServer({ now: { time: "2026-12-26T14:32:00", fixed: true }, log: { info() {}, warn() {}, error() {}, debug() {} } });
    admin = await loginAdmin(server);
    store = server.app.store;
    cari = (await must("cari", admin.post(`${W}/accounts`, { name: "Dolu Cari", type: "customer" }))).id;
    await must("hareket", admin.post(`${W}/accounts/${cari}/entries`, { kind: "debt", amount: "50", date: "2026-12-10" }));
  });
  after(() => server.close());
  // Store'un run'ı bir kez hata verir (ürün kodu değişmez): hangi SQL'de düşeceği verilir.
  const dusur = async (kalip, error, is) => {
    const asil = store.run;
    store.run = (sql, ...args) => {
      if (kalip.test(sql)) throw error();
      return asil(sql, ...args);
    };
    try {
      return await is();
    } finally {
      store.run = asil;
    }
  };
  const satirlar = (ek = "") => store.all(`SELECT * FROM error_log ${ek} ORDER BY last_at DESC, rowid DESC`);

  it("500: yanıt bugünkü cümle, satırda kişi / bilgisayar / yer / sayaç; istek gövdesi hiçbir sütunda yok", async () => {
    const govde = kasa({ description: "GOVDEISARETI", password: "Cok-Gizli-1" });
    for (let k = 0; k < 3; k += 1) {
      const yanit = await dusur(/INTO cash_entries/, () => new TypeError("Cannot read properties of undefined (reading 'x')"), () => admin.post(`${W}/cash`, govde));
      assert.deepEqual([yanit.status, yanit.data.error], [500, "Sunucu işlemi tamamlayamadı."]);
    }
    const [satir, ...oteki] = satirlar();
    assert.equal(oteki.length, 0);
    assert.deepEqual([satir.kind, satir.status, satir.count, satir.method, satir.route, satir.code, satir.ip], ["error", 500, 3, "POST", "/api/workspace/cash", "TypeError", "127.0.0.1"]);
    assert.match(satir.place, /routes\/[\w-]+\.mjs:\d+/);
    assert.ok(!/GOVDEISARETI|Cok-Gizli/.test(JSON.stringify(satir)));
    assert.equal(store.get("SELECT COUNT(*) AS n FROM cash_entries WHERE description = 'GOVDEISARETI'").n, 0);
    const [ekran] = await must("ekran", admin.get("/api/admin/audit/errors"));
    assert.deepEqual([ekran.screen, ekran.count, ekran.kind], ["Kasa", 3, "error"]);
  });

  it("bozuk JSON'un içeriği yazılmaz", async () => {
    await admin.raw("POST", `${W}/cash`, { body: '{"name": Ayşe Uydurma 0500 111 22 33', headers: { "content-type": "application/json" } });
    assert.ok(!/Ayşe|0500 111/.test(JSON.stringify(satirlar())));
  });

  it("reddedilen silme: neden ve kayıt numarası; yanıt aynı", async () => {
    const yanit = await admin.del(`${W}/accounts/${cari}`);
    assert.equal(yanit.status, 409);
    const [satir] = satirlar("WHERE kind = 'refused'");
    assert.deepEqual([satir.status, satir.entity_id, satir.message, satir.route], [409, cari, yanit.data.error, "/api/workspace/accounts/:id"]);
  });

  it("reddedilen her silme yazılır: POST ile silen uçlar ve kendi hesabını silme (400)", async () => {
    const say = () => store.get("SELECT COALESCE(SUM(count), 0) AS n FROM error_log WHERE kind = 'refused'").n;
    const uye = await createUser(server, admin, { username: "per", name: "Per Sonel", role: "personel" });
    const ben = store.get("SELECT id FROM users WHERE username = 'admin'").id;
    const uclar = ["deleted", "tabs/hide", "columns/hide", "sessions/delete", "dataset/missing", "invoices/bulk-delete", "invoices/bulk-cancel", "invoices/x/cancel", "plans/imports/x/undo", "bank/events/x/reverse", "bank/setup/x/undo", "bank/pos/sales/x/void", "tax/vat-offset/x/reverse", "whatsapp/kvkk-erase"];
    const istekler = uclar.map(yol => [yol, () => uye.post(`${W}/${yol}`, {}), 403]);
    for (const [ad, iste, durum] of [...istekler, ["kendi hesabı", () => admin.del(`/api/admin/users/${ben}`), 400]]) {
      const once = say();
      assert.equal((await iste()).status, durum, ad);
      assert.equal(say() - once, 1, ad);
    }
    assert.equal(DELETE_ROUTES.size, uclar.length + 1, "yeni uç bu listeye de yazılır (+1: Şirket Verisini Sıfırla)");
  });

  it("toplu kaydetmede program hatası: belge belge yazılır, kullanıcıya ham ileti gitmez", async () => {
    const taslak = async tutar => (await must("taslak", admin.post(`${W}/invoices`, { kind: "sale", accountId: cari, status: "draft", issueDate: "2026-12-20", lines: [{ name: "Uydurma Kalem", qty: 1, unitPrice: tutar, vatRate: 0 }], payment: { rest: "open" } }))).id;
    const ids = [await taslak(5), await taslak(6)];
    const sonuc = await dusur(/account_entries|UPDATE invoices SET/, () => new TypeError("Cannot read properties of undefined (reading 'x')"), () => admin.post(`${W}/invoices/bulk-issue`, { ids, force: true }));
    assert.equal(sonuc.status, 200);
    assert.deepEqual(sonuc.data.data.results.map(item => [item.ok, item.message]), [[false, "Sunucu işlemi tamamlayamadı."], [false, "Sunucu işlemi tamamlayamadı."]]);
    const [satir] = satirlar("WHERE route = '/api/workspace/invoices/bulk-issue'");
    assert.deepEqual([satir.kind, satir.count, satir.code, ids.includes(satir.entity_id)], ["error", 2, "TypeError", true]);
  });

  it("Hata Kaydı yazılamazsa asıl yanıt değişmez", async () => {
    const once = satirlar().length;
    const yanit = await dusur(/error_log|INTO cash_entries/, () => new RangeError("deneme"), () => admin.post(`${W}/cash`, kasa()));
    assert.deepEqual([yanit.status, yanit.data.error], [500, "Sunucu işlemi tamamlayamadı."]);
    assert.equal(satirlar().length, once);
    await must("sonraki yazma", admin.post(`${W}/cash`, kasa({ amount: "11" })));
  });

  it("B15 — disk dolu ve kilitli dosya: neden Türkçe söylenir, kayıt yazılmamıştır", async () => {
    const dolu = await dusur(/INTO cash_entries/, () => Object.assign(new Error("database or disk is full"), { code: "ERR_SQLITE_ERROR", errcode: 13 }), () => admin.post(`${W}/cash`, kasa({ description: "dolu" })));
    assert.deepEqual([dolu.status, dolu.data.code, dolu.data.error], [500, "disk-full", "Sunucu bilgisayarın diskinde yer kalmadı; işlem kaydedilmedi. Diskte yer açıp yeniden deneyin."]);
    const kilit = await dusur(/INTO cash_entries/, () => Object.assign(new Error("database is locked"), { code: "ERR_SQLITE_ERROR", errcode: 5 }), () => admin.post(`${W}/cash`, kasa({ description: "dolu" })));
    assert.equal(kilit.data.code, "db-busy");
    assert.match(kilit.data.error, /^Şirketin veri dosyası şu anda başka bir işlem ya da program tarafından kullanılıyor; işlem kaydedilmedi\./);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM cash_entries WHERE description = 'dolu'").n, 0);
  });

  it("zamanlanmış yedek alınamazsa kimse ekranda değilken de Hata Kaydı'na düşer", async () => {
    const yer = mkdtempSync(path.join(tmpdir(), "destekofis-yedek-hata-"));
    const klasor = path.join(yer, "yedekler");
    const app = createApp({ dataDir: path.join(yer, "veri"), backupDir: klasor, scheduleBackups: true, backupOnStartDelayMs: 200, startLicenseTimers: false, log: { info() {}, warn() {}, error() {}, debug() {} }, env: { HUKUK_ADMIN_PASSWORD: ADMIN_PASSWORD, HUKUK_DATASET_AUTOSYNC: "0", HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      rmSync(klasor, { recursive: true, force: true });
      writeFileSync(klasor, "x"); // yedek klasörü yerine dosya: klasör açılamaz
      let satir = null;
      for (let k = 0; k < 100 && !satir; k += 1) {
        await new Promise(resolve => setTimeout(resolve, 50));
        satir = app.store.get("SELECT * FROM error_log WHERE method = 'ARKA PLAN'");
      }
      assert.ok(satir, "satır yok");
      assert.deepEqual([satir.kind, satir.route, satir.actor_name], ["error", "Zamanlanmış yedek (001)", "Sistem"]);
    } finally {
      await app.close();
      rmSync(yer, { recursive: true, force: true });
    }
  });

  it("dosya başka bağlantıda kilitliyken hata yazımı isteği bekletmez", () => {
    const baska = new DatabaseSync(server.app.config.dbPath);
    const kayit = createErrorLog(store, { now: server.app.config.now });
    baska.exec("BEGIN IMMEDIATE");
    const bas = performance.now();
    try {
      assert.equal(kayit.record(new Error("kilitliyken")), false);
    } finally {
      baska.exec("ROLLBACK");
      baska.close();
    }
    assert.ok(performance.now() - bas < 3000, `${performance.now() - bas} ms`);
    assert.equal(kayit.record(new Error("kilitliyken")), true);
    assert.ok(path.isAbsolute(server.app.config.dbPath));
  });
});
