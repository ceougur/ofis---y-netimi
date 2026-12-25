// 2.5.2 D4b TUR 1 — (1) TABLO SINIFLAMASI: şemadaki her tablo hem planın sınıf listesinde (DEVIR_TABLE_CLASSES) hem uygulayıcının kuralında (APPLY_RULES); sınıfsız yeni tablo eklenince
// KIRMIZI (zorlama: göçlerden sonra şemaya kuralsız tablo eklenir — kırmızının NEDENİ okunur, ders 38). (2) DEVİR NEDEN DURDU: uygulayıcının her durma nedeni üretilir, dört alanı temiz
// (iç kod / İngilizce / alan adı / tablo adı yok), adım adım; kaynak taraması (tablodaki her kod sınanır). (3) DAR İŞLEVLER: pruneVouchersThrough (K / K+1 sınırı, aynı gün sırası, izler kalır,
// tetikleyiciler geri gelir, işlem dışında çağrılamaz) ve pruneThrough (kapsam K, satırsız tek koşu, kilit izi tutar, açılış onarımı dokunmaz).
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { runMigrations } from "../server/lib/migrations.mjs";
import { createStore } from "../server/lib/db.mjs";
import { createPeriod } from "../server/lib/period.mjs";
import { createClock } from "../server/lib/clock.mjs";
import { createLedgerVouchers } from "../server/lib/ledger-vouchers.mjs";
import { lockDigestOf, LOCK_SQL_VERSION } from "../server/lib/integrity.mjs";
import { boot, must } from "./banka-210-ortak.mjs";

const apply = await import("../server/lib/devir/apply.mjs").catch(() => null);
const iletiler = await import("../server/lib/devir/iletiler.mjs");
const vouchersModule = await import("../server/lib/ledger-vouchers.mjs");
const snapshotsModule = await import("../server/lib/ledger-snapshots.mjs");
const reader = await import("../server/lib/devir/plan-reader.mjs");
const K = "2026-12-31";

function migrated() {
  const db = new DatabaseSync(":memory:");
  const store = createStore(db);
  runMigrations(store);
  return { db, store, tables: () => db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all().map(row => row.name) };
}

describe("D4b tur 1 — tablo sınıflaması (şemadaki her tablo)", () => {
  it("göçlerden sonraki şemanın HER tablosu planın sınıf listesinde ve uygulayıcının kuralında; kural yalnız bilinen değerlerle", () => {
    assert.ok(apply?.tableRuleProblems, "uygulayıcı yok (eski kod)");
    const { tables } = migrated();
    const problems = apply.tableRuleProblems(tables());
    assert.deepEqual(problems.kuralsiz, [], "kuralı olmayan tablo");
    assert.deepEqual(problems.sinifsiz, [], "sınıfı olmayan tablo");
    // Koşullu tablolar (geri yüklemede gelen) şemada yoksa "fazla" olağandır; başka fazlalık yok.
    assert.deepEqual(problems.fazla, ["backup_meta", "edoc_usage_defter"]);
    assert.deepEqual(Object.keys(apply.APPLY_RULES).sort(), Object.keys(reader.DEVIR_TABLE_CLASSES).sort(), "iki liste aynı tablo kümesi");
    const allowed = { arsiv: new Set(["aynen", "budanir", "bosaltilir", "anonim", "alan", "evrak", "supheli", "kart", "pos", "donmus"]), yeniYil: new Set(["aynen", "budanir", "acik-kalir", "alan", "fis", "donmus"]) };
    for (const [table, rule] of Object.entries(apply.APPLY_RULES)) {
      assert.ok(allowed.arsiv.has(rule.arsiv) && allowed.yeniYil.has(rule.yeniYil), `${table}: ${JSON.stringify(rule)}`);
      const cls = reader.DEVIR_TABLE_CLASSES[table].sinif;
      if (cls === "B") assert.ok(["budanir", "donmus"].includes(rule.arsiv), `${table}: B sınıfı arşivde budanır`);
      if (cls === "D") assert.ok(["aynen", "alan", "anonim"].includes(rule.arsiv), `${table}: D sınıfı arşivde dokunulmaz (ayar / KVKK izi dışında)`);
      if (cls === "O") assert.equal(rule.yeniYil, "aynen", `${table}: ortak katman yeni yılda aynen`);
    }
  });

  it("ZORLAMA: şemaya kuralsız yeni tablo eklenince kırmızı (neden: tablonun adı kuralsız ve sınıfsız listede)", () => {
    assert.ok(apply?.tableRuleProblems, "uygulayıcı yok (eski kod)");
    const { db, tables } = migrated();
    db.exec("CREATE TABLE yeni_para_tablosu (id TEXT PRIMARY KEY, amount REAL)");
    const problems = apply.tableRuleProblems(tables());
    assert.deepEqual(problems.kuralsiz, ["yeni_para_tablosu"]);
    assert.deepEqual(problems.sinifsiz, ["yeni_para_tablosu"]);
  });
});

describe("D4b tur 1 — arşivin KVKK / ortak katman hazırlığı (B-1, G8)", () => {
  it("scrubArchive: WhatsApp iş satırında telefon / içerik / PDF adı boşalır, PDF tablosu boşalır, gönderim kaydında telefon ve metin boşalır; oturum ve mobil tabloları boşalır; satır sayıları (iz) kalır", () => {
    assert.ok(apply?.scrubArchive, "uygulayıcı yok (eski kod)");
    const { db, store } = migrated();
    db.exec("PRAGMA foreign_keys = OFF"); // örnek satırlar (kullanıcı / toplu gönderim satırı kurulmadan)
    db.exec(`INSERT INTO wa_jobs (id, batch_id, account_id, account_name, phone_e164, template, params_json, pdf_name, state, created_at, updated_at)
             VALUES ('j1', 'b1', 'c1', 'Ayşe Demir', '+905551112233', 'odeme_hatirlatma', '["Ayşe","1.200,00 TL"]', 'ekstre.pdf', 'delivered', 'x', 'x')`);
    db.exec("INSERT INTO wa_job_pdfs (job_id, pdf, created_at) VALUES ('j1', X'255044', 'x')");
    db.exec("INSERT INTO message_sends (id, batch_id, account_id, kind, phone, body, created_by, created_at) VALUES ('m1', 'b1', 'c1', 'message', '05551112233', 'Merhaba Ayşe', 'u', 'x')");
    db.exec("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES ('t', 'u', 'x', 'x')");
    const out = store.tx(() => store.raw("test", () => apply.scrubArchive(store)));
    assert.equal(out.wa_job_pdfs, 1);
    assert.deepEqual({ ...db.prepare("SELECT phone_e164 AS p, params_json AS j, pdf_name AS n, account_id AS a, state AS s FROM wa_jobs").get() }, { p: "", j: "[]", n: "", a: "c1", s: "delivered" });
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM wa_job_pdfs").get().n, 0);
    assert.deepEqual({ ...db.prepare("SELECT phone AS p, body AS b, account_id AS a FROM message_sends").get() }, { p: "", b: "", a: "c1" });
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM sessions").get().n, 0);
  });
});

describe("D4b tur 1 — arşivde K'deki hâlin geri kurulması (100 bin satırlık eğitim verisinde ölçülen üç açık — rapor §7)", () => {
  it("pruneArchive: K'den sonra kapatılan kart açık (kapanış günü programın tanımıyla: closed_at, eski kartta son güncelleme), K'den sonra kapanan tahsile verme bekleyen, K'den sonra ters kaydedilen ≤K banka işlemi etkin; K ve öncesinde kapanmış olan AYNEN", () => {
    assert.ok(apply?.pruneArchive, "uygulayıcı yok (eski kod)");
    const { db, store } = migrated();
    db.exec("PRAGMA foreign_keys = OFF");
    const plan = (id, status, closedAt, updatedAt) =>
      db.prepare("INSERT INTO plans (id, name, total, status, created_by, created_at, updated_at, registered_on, closed_at) VALUES (?, 'Kart', 100, ?, 'u', '2026-03-01T00:00:00Z', ?, '2026-03-01', ?)").run(id, status, updatedAt, closedAt);
    plan("k-sonra", "closed", "2027-01-10", "2027-01-10T09:00:00Z");
    plan("k-gunu", "closed", K, "2026-12-31T09:00:00Z");
    plan("eski-bos", "closed", null, "2027-02-01T09:00:00Z"); // closed_at boş (2.0.13 öncesi) — kapanış günü son güncelleme
    plan("eski-once", "closed", null, "2026-06-01T09:00:00Z");
    db.exec(`INSERT INTO cheques (id, direction, instrument, amount, issue_date, due_date, status, created_by, created_at, updated_at) VALUES ('c1', 'in', 'cheque', 10, '2026-10-01', '2027-02-01', 'collected', 'u', 'x', 'x'), ('c2', 'in', 'cheque', 10, '2026-10-01', '2026-12-01', 'collected', 'u', 'x', 'x')`);
    db.exec(`INSERT INTO cheque_collections (id, cheque_id, bank_account_id, given_date, status, closed_date, event_id, close_event_id, created_by, created_at, updated_at)
             VALUES ('t1', 'c1', 'b', '2026-11-01', 'collected', '2027-01-15', 'e', 'e2', 'u', 'x', 'x'), ('t2', 'c2', 'b', '2026-11-01', 'collected', '2026-12-20', 'e', 'e3', 'u', 'x', 'x')`);
    const event = (id, date, status, reversedBy, type = "fee") => db.prepare("INSERT INTO fin_events (id, year, seq, no, type, date, status, origin, src_table, method, reversed_by, created_by, created_at) VALUES (?, 2026, ?, ?, ?, ?, ?, 'manual', '', '', ?, 'u', 'x')").run(id, Number(id.replace(/\D/g, "")) || 1, id, type, date, status, reversedBy);
    event("f1", "2026-12-10", "reversed", "f2");
    event("f2", "2027-01-05", "active", "", "reversal");
    event("f3", "2026-12-11", "reversed", "f4");
    event("f4", "2026-12-12", "active", "", "reversal");
    event("f5", "2026-12-13", "reversed", "f6");
    event("f6", K, "active", "", "reversal"); // ters kaydı TAM K günü: arşivde kalır, asıl işlem ters kaydedilmiş kalır (sınır)
    const out = store.tx(() => store.raw("test", () => apply.pruneArchive(store, K)));
    const status = id => db.prepare("SELECT status, closed_at AS c FROM plans WHERE id = ?").get(id);
    assert.deepEqual({ ...status("k-sonra") }, { status: "active", c: null });
    assert.deepEqual({ ...status("eski-bos") }, { status: "active", c: null });
    assert.deepEqual({ ...status("k-gunu") }, { status: "closed", c: K });
    assert.deepEqual({ ...status("eski-once") }, { status: "closed", c: null });
    assert.equal(out["plans.kapanis"], 2);
    assert.deepEqual(db.prepare("SELECT id, status, closed_date AS d, close_event_id AS e FROM cheque_collections ORDER BY id").all().map(row => ({ ...row })), [{ id: "t1", status: "pending", d: "", e: "" }, { id: "t2", status: "collected", d: "2026-12-20", e: "e3" }]);
    assert.deepEqual(db.prepare("SELECT id, status, reversed_by AS r FROM fin_events ORDER BY id").all().map(row => ({ ...row })), [
      { id: "f1", status: "active", r: "" }, { id: "f3", status: "reversed", r: "f4" }, { id: "f4", status: "active", r: "" }, { id: "f5", status: "reversed", r: "f6" }, { id: "f6", status: "active", r: "" },
    ]);
  });

  it("writeOpenings (stok): planın yuvarlanmış birim maliyeti miktarla çarpılınca planın değerini vermiyorsa birim fiyat değer ÷ miktar — Ana Defter'in açılış değeri (miktar × birim, kuruşa) = plan", async () => {
    assert.ok(apply?.writeOpenings, "uygulayıcı yok (eski kod)");
    const { stockOpeningValue } = await import("../server/lib/general-ledger.mjs");
    const { db, store } = migrated();
    db.exec("PRAGMA foreign_keys = OFF");
    const period = createPeriod({ store, now: createClock({ time: "2027-01-05T10:00:00+03:00", fixed: true }) });
    const plan = { newYear: { stok: [
      { kimlik: "devir-2026-stok-u1", urun: "u1", miktar: 1000, birimMaliyet: 33.3333, degerMinor: 3333333, tarih: "2027-01-01" },
      { kimlik: "devir-2026-stok-u2", urun: "u2", miktar: 7, birimMaliyet: 120, degerMinor: 84000, tarih: "2027-01-01" },
    ] } };
    store.tx(() => store.raw("test", () => apply.writeOpenings(store, { period, ledger: {}, bank: null }, { K, plan, runId: "devir-2026-deneme1", user: { id: "u" }, at: "2027-01-05T07:00:00.000Z" })));
    const rows = db.prepare("SELECT item_id AS urun, qty, unit_price AS unitPrice, amount FROM stock_moves WHERE devir_run = 'devir-2026-deneme1' ORDER BY item_id").all().map(row => ({ ...row }));
    assert.deepEqual(rows.map(row => [row.urun, Math.round(stockOpeningValue(row) * 100), Math.round(row.amount * 100)]), [["u1", 3333333, 3333333], ["u2", 84000, 84000]]);
    assert.equal(rows[1].unitPrice, 120, "çarpım tutuyorsa planın birim maliyeti aynen");
  });
});

describe("D4b tur 1 — DEVİR NEDEN DURDU: uygulayıcının her nedeni dört alanlı, temiz", () => {
  const tables = new RegExp(`\\b(${Object.keys(reader.DEVIR_TABLE_CLASSES).join("|")})\\b`);
  const samples = {
    "on-izleme-gerekli": {}, "on-denetim": { adet: 3 }, "devir-suruyor": { sirket: "002 · Örnek Ltd." }, bakimda: { sirket: "001 · Merkez" },
    "disk-dolu": { gerekBayt: 3 * 1024 ** 3, bosBayt: 512 * 1024 ** 2 }, degismez: { adlar: ["Arşivde Kesim Gününden Sonra Satır Yok", "Tablo Sayıları", "A", "B", "C", "D", "E"] },
    "yedek-alinamadi": { neden: "diskte yer kalmadı" }, // 2.5.5 ZEMİN
    kesinti: {}, "yazim-reddedildi": {}, beklenmeyen: {},
    // KTA-2 (d): Devri Yenile'nin denetimi (B1).
    "yenile-denetim": { farklar: [{ tur: "cari", ad: "“Düzeltilecek Cari” carisinin devir açılışı", beklenen: 90000, bulunan: 90100 }], adet: 1 },
  };
  it("tablodaki HER kod üretilir (kaynak taraması: kod listesi = sınanan liste); dört alan, yasak kalıp yok, tablo adı yok, en az iki adım, güvence", () => {
    assert.ok(iletiler.DEVIR_UYGULAMA_KODLARI, "uygulayıcının iletileri yok (eski kod)");
    assert.deepEqual([...iletiler.DEVIR_UYGULAMA_KODLARI].sort(), Object.keys(samples).sort(), "yeni neden eklendiyse bu testte de üretilmeli");
    for (const [kod, ayrinti] of Object.entries(samples)) {
      const ileti = iletiler.devirUygulamaIletisi(kod, ayrinti);
      assert.equal(ileti.kod, kod);
      assert.equal(ileti.seviye, "durdurur");
      assert.deepEqual(iletiler.iletiDenetimi(ileti), [], `${kod}: ${ileti.metin}`);
      for (const value of [ileti.baslik, ileti.neOldu, ileti.neden, ileti.metin, ...ileti.neYapmali]) assert.equal(tables.test(value), false, `${kod}: tablo adı — ${value}`);
      assert.ok(ileti.neYapmali.length >= 2, `${kod}: adım adım`);
      assert.ok(ileti.nereye?.ekran, `${kod}: gidilecek yer`);
      assert.match(ileti.metin, /Verileriniz değişmedi/, `${kod}: güvence`);
    }
    assert.match(iletiler.devirUygulamaIletisi("disk-dolu", samples["disk-dolu"]).neOldu, /en az 3,00 GB boş yer gerekiyor, 512,00 MB var/);
    // KTA-2 (f): teknik denetim adları görünmez — bilinen ad kısa cümlesiyle, tanınmayanlar tek cümlede sayılır.
    assert.match(iletiler.devirUygulamaIletisi("degismez", samples.degismez).neOldu, /: arşivde kesim gününden sonra tarihli kayıt kaldı ve devrin 6 iç denetimi tutmadı\.$/);
    assert.match(iletiler.devirUygulamaIletisi("devir-suruyor", samples["devir-suruyor"]).neOldu, /“002 · Örnek Ltd\.” şirketinde/);
    assert.equal(iletiler.devirUygulamaIletisi("bilinmeyen-kod").kod, "beklenmeyen", "bilinmeyen kod → beklenmeyen");
  });
});

describe("D4b tur 1 — dar işlevler (fiş defteri ve donmuş defter budaması)", () => {
  const now = createClock({ time: "2027-01-05T10:00:00+03:00", fixed: true });
  const post = (vouchers, date, key) => vouchers.post({ id: "u1", display_name: "Yönetici" }, { type: "manual", date, description: key, requestKey: `deneme-${key}`, lines: [{ account: "770", debit: 1000 }, { account: "500", credit: 1000 }] });
  const fresh = () => {
    const { db, store } = migrated();
    const vouchers = createLedgerVouchers({ store, period: createPeriod({ store, now }), now, ownedAccounts: () => new Set() });
    for (const [date, key] of [["2026-12-30", "a"], [K, "b"], [K, "c"], ["2027-01-01", "d"], ["2027-01-01", "e"]]) post(vouchers, date, key);
    return { db, store };
  };
  it("pruneVouchersThrough keep 'after': ≤K fişler ve satırları gider, K+1 fişleri yazım sırasıyla kalır, izler BUDANMAZ, tetikleyiciler geri gelir; işlem dışında çağrılamaz", () => {
    assert.ok(vouchersModule.pruneVouchersThrough, "dar işlev yok (eski kod)");
    const { db, store } = fresh();
    assert.throws(() => vouchersModule.pruneVouchersThrough(store, K), /yalnız veri tabanı işleminin içinde/);
    const result = store.tx(() => vouchersModule.pruneVouchersThrough(store, K, { keep: "after" }));
    assert.deepEqual(result, { ledger_vouchers: 3, ledger_voucher_lines: 6 });
    assert.deepEqual(db.prepare("SELECT description AS d FROM ledger_vouchers ORDER BY rowid").all().map(row => row.d), ["d", "e"]);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM ledger_voucher_lines").get().n, 4);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE type = 'ledger.voucher.created'").get().n, 5, "izler kalır (C2 §11 kısıt (1))");
    assert.throws(() => db.exec("DELETE FROM ledger_vouchers"), /ledger_vouchers|değiştirilemez|silinemez/i, "tetikleyiciler yeniden kuruldu");
  });
  it("pruneVouchersThrough keep 'through' (arşiv): yalnız K ve öncesi kalır (K günü iki fiş dahil)", () => {
    assert.ok(vouchersModule.pruneVouchersThrough, "dar işlev yok (eski kod)");
    const { db, store } = fresh();
    store.tx(() => vouchersModule.pruneVouchersThrough(store, K, { keep: "through" }));
    assert.deepEqual(db.prepare("SELECT description AS d FROM ledger_vouchers ORDER BY rowid").all().map(row => row.d), ["a", "b", "c"]);
  });

  it("pruneThrough: kilitli (K) dosyada donmuş satırlar ve koşular gider, kapsamı K olan tek satırsız koşu kalır; kilit izi tutar; açılış onarımı dokunmaz; tetikleyiciler geri gelir", async () => {
    assert.ok(snapshotsModule.pruneThrough, "dar işlev yok (eski kod)");
    const side = await boot({ now: { time: "2027-01-05T10:00:00+03:00", fixed: true } });
    let copy;
    try {
      const a = (await must("cari", side.api.post("/api/workspace/accounts", { name: "Dondurma Carisi", type: "customer" }))).id;
      await must("Borç Yaz", side.api.post(`/api/workspace/accounts/${a}/entries`, { kind: "debt", amount: "500", date: "2026-11-01", note: "Kasım" }));
      await must("kilit", side.api.put("/api/admin/period-lock", { lockedUntil: K }));
      copy = path.join(mkdtempSync(path.join(tmpdir(), "d4b1-dar-")), "kopya.sqlite");
      side.server.app.db.exec(`VACUUM INTO '${copy.replaceAll("'", "''")}'`);
    } finally {
      await side.server.close();
    }
    const db = new DatabaseSync(copy);
    try {
      const store = createStore(db);
      const before = db.prepare("SELECT COUNT(*) AS runs, (SELECT COUNT(*) FROM ledger_snapshots) AS rows FROM ledger_snapshot_runs").get();
      assert.ok(before.runs >= 1 && before.rows >= 1, "ön koşul: donmuş satır var");
      assert.throws(() => snapshotsModule.pruneThrough(store, K), /işleminin içinde/);
      const result = store.tx(() => store.raw("test", () => {
        db.prepare("DELETE FROM account_entries WHERE date <= ?").run(K);
        return snapshotsModule.pruneThrough(store, K, { now });
      }));
      assert.equal(result.lines, before.rows);
      const runs = db.prepare("SELECT kind, state, from_date AS f, through AS t, reason, line_count AS n, source_digest AS d, digest_version AS v FROM ledger_snapshot_runs").all().map(row => ({ ...row }));
      assert.equal(runs.length, 1);
      assert.deepEqual({ ...runs[0], d: "" }, { kind: "freeze", state: "done", f: "", t: K, reason: "devir", n: 0, d: "", v: LOCK_SQL_VERSION });
      assert.equal(runs[0].d, lockDigestOf(store, K, { version: LOCK_SQL_VERSION }), "kilit izi budamadan sonraki veriden");
      assert.equal(db.prepare("SELECT COUNT(*) AS n FROM ledger_snapshots").get().n, 0);
      assert.equal(db.prepare("SELECT COUNT(*) AS n FROM audit_events WHERE type = 'ledger.snapshot.frozen' AND entity_id = ?").get(`ledger-snapshot-run:${result.run}`).n, 1, "dondurma izi");
      assert.throws(() => db.exec("DELETE FROM ledger_snapshot_runs"), /silinemez/);
      const { servicesFor } = await import("../server/lib/devir/devir-worker.mjs");
      const services = servicesFor(store, "2027-01-05T07:00:00.000Z");
      assert.equal(services.ledger.snapshots.coverage(), K);
      assert.deepEqual(services.ledger.snapshots.repairOnOpen(), { action: "none", pending: false, damaged: false }, "açılış onarımı kapsamı indirmez");
      const problems = services.ledger.snapshots.checks();
      assert.equal(JSON.stringify(problems).includes("Kaynağı Değişti"), false, `kilit izi yanlış alarmı yok: ${JSON.stringify(problems).slice(0, 400)}`);
    } finally {
      db.close();
    }
  });
});
