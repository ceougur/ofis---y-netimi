// 2.5.2 D4a TUR 1 — göç 55 (G-1: çek / senet olay türüne 'devir'; cheque_events yeniden kurulur), 56 (G-2: devir_run), 57 (G-5: şüpheli kaydın / taksit kartının devir açılış tutarı).
// Tasarım: docs/devir/2.5.2-DEVAM/d4a1-tasarim.md §1. ESKİ SÜRÜM: v2.5.0'ın GERÇEK koduyla, kendi API'sinden üretilmiş dosya (test/fixtures/d4a1-v250/uret.mjs.txt) — zincirleme göç
// (54 → 57) olayları rowid'leriyle (geri alınan olayın bıraktığı boşluk dahil) AYNEN taşır, kilit izi ve Mutabakat bozulmaz, evrak ekranı aynı durumları gösterir.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { LATEST_VERSION, MIGRATIONS } from "../server/lib/migrations.mjs";
import { loginAdmin, removeTestDir, startTestServer } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "d4a1-v250");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v250.json"), "utf8"));
const DEVIR_TABLES = ["account_entries", "cash_entries", "stock_moves", "plan_entries", "fin_events", "cheque_events"];
const cols = (store, table) => store.all(`PRAGMA table_info(${table})`).map(row => row.name);
const indexes = store => store.all("SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'cheque_events' AND sql IS NOT NULL ORDER BY name").map(row => `${row.name}|${row.sql.replace(/\s+/g, " ")}`);
const NOW = "2026-11-25T10:00:00+03:00";

describe("D4a tur 1 — göç 55–57 (yeni dosya)", () => {
  let server;
  before(async () => {
    server = await startTestServer({ now: { time: NOW, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
  });
  after(() => server?.close());

  it("son göç 57; 55 / 56 / 57 adları ve sırası", () => {
    // 2.5.2 D4a tur 2 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 58 (G-3 KDV açılışı dönem boyutu), 59 (G-4 arşiv başvurusu) eklendi; 55–57'nin sırası aynı.
    assert.equal(LATEST_VERSION, 73); // 2.5.2 D4a TUR 6 — BEKLENTİ BİLEREK DEĞİŞTİ (göç 60–63 eklendi (kayıt tahsilatı açılışı, ürün kartı fiyat geçmişi, BM-6 devir_role, KDV Özeti detayı)) — KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68 — iadenin kestiği taksit kaydı). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    assert.deepEqual(MIGRATIONS.filter(item => item.version >= 55 && item.version <= 57).map(item => item.version), [55, 56, 57]);
    assert.equal(server.app.store.get("PRAGMA user_version").user_version, 73); // 2.5.2 D4a TUR 6 — BEKLENTİ BİLEREK DEĞİŞTİ (göç 60–63 eklendi (kayıt tahsilatı açılışı, ürün kartı fiyat geçmişi, BM-6 devir_role, KDV Özeti detayı)); 2.5.2 D4a tur 2 — BEKLENTİ BİLEREK DEĞİŞTİ (göç 58 / 59) — KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68 — iadenin kestiği taksit kaydı). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
  });

  it("G-1: cheque_events 'devir' türünü kabul eder, bilinmeyen türü reddeder", () => {
    const db = server.app.db;
    const insert = kind => db.prepare("INSERT INTO cheque_events (id, cheque_id, kind, date, amount, to_status, created_by, created_at) VALUES (?, 'c', ?, '2027-01-01', 1, 'portfolio', 't', 't')").run(`ev-${kind}`, kind);
    insert("devir");
    assert.equal(server.app.store.get("SELECT kind FROM cheque_events WHERE id = 'ev-devir'").kind, "devir");
    assert.throws(() => insert("uydurma"), /CHECK constraint failed/);
    db.prepare("DELETE FROM cheque_events WHERE id = 'ev-devir'").run();
  });

  it("G-2: altı tabloda devir_run (boş varsayılan) + kısmi dizin", () => {
    const store = server.app.store;
    for (const table of DEVIR_TABLES) {
      assert.ok(cols(store, table).includes("devir_run"), `${table}.devir_run`);
      const index = store.get("SELECT sql FROM sqlite_master WHERE type = 'index' AND name = ?", `idx_${table}_devir_run`);
      assert.match(index?.sql || "", /WHERE devir_run <> ''/, `${table} kısmi dizin`);
    }
  });

  it("G-5: doubtful_receivables (devir_run, devir_open_minor, devir_provision_minor) ve plans (devir_run, devir_open_minor)", () => {
    const store = server.app.store;
    for (const name of ["devir_run", "devir_open_minor", "devir_provision_minor"]) assert.ok(cols(store, "doubtful_receivables").includes(name), name);
    for (const name of ["devir_run", "devir_open_minor"]) assert.ok(cols(store, "plans").includes(name), name);
  });

  it("eşgüçlü: 55 / 56 / 57 yeniden koşunca şema ve satırlar değişmez", () => {
    const store = server.app.store;
    const before = store.all("SELECT type, name, sql FROM sqlite_master ORDER BY type, name");
    for (const migration of MIGRATIONS.filter(item => item.version >= 55 && item.version <= 57)) store.tx(() => migration.up(store, {}));
    assert.deepEqual(store.all("SELECT type, name, sql FROM sqlite_master ORDER BY type, name"), before);
  });
});

describe("D4a tur 1 — v2.5.0'ın GERÇEK verisinde zincirleme göç (54 → 57)", () => {
  let root;
  let server;
  let client;
  let dataDir;
  before(async () => {
    assert.equal(OLD.kod, "v2.5.0", "ön koşul: fikstür v2.5.0'ın gerçek koduyla üretildi");
    assert.equal(OLD.surum, 54, "ön koşul: dosya şeması 54");
    const rowids = OLD.olaylar.map(row => row.r);
    assert.ok(rowids.some((value, index) => index > 0 && value !== rowids[index - 1] + 1), "ön koşul: geri alınan olayın rowid boşluğu var");
    root = mkdtempSync(path.join(tmpdir(), "d4a1-goc-"));
    dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
    server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), now: { time: NOW, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    client = await loginAdmin(server);
  });
  after(async () => {
    await server?.close();
    if (root) removeTestDir(root);
  });

  it("şema 57; göç öncesi yedek alındı", () => {
    assert.equal(server.app.store.get("PRAGMA user_version").user_version, 73); // 2.5.2 D4a TUR 6 — BEKLENTİ BİLEREK DEĞİŞTİ (göç 60–63 eklendi (kayıt tahsilatı açılışı, ürün kartı fiyat geçmişi, BM-6 devir_role, KDV Özeti detayı)); 2.5.2 D4a tur 2 — BEKLENTİ BİLEREK DEĞİŞTİ (göç 58 / 59) — KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68 — iadenin kestiği taksit kaydı). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    const names = readdirSync(path.join(root, "backups"), { recursive: true }).map(String);
    assert.ok(names.some(name => name.includes("pre-migration-v73")), `göç öncesi yedek: ${names.join(", ")}`); // 2.5.3 P1 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 68 (iadenin kestiği taksit kaydı — F-5 = A). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
  });

  it("olaylar rowid'leriyle (boşluk dahil) ve değerleriyle AYNEN; devir_run boş", () => {
    const rows = server.app.store.all("SELECT rowid AS r, id, cheque_id AS chequeId, kind, date, amount, from_status AS fromStatus, to_status AS toStatus, method, devir_run AS run FROM cheque_events ORDER BY rowid");
    assert.deepEqual(rows.map(({ run, ...row }) => ({ ...row })), OLD.olaylar);
    assert.equal(rows.filter(row => row.run !== "").length, 0);
  });

  it("dizinler yeni dosyadakiyle aynı (göç 55 eski dizinleri kendi metinleriyle yeniden kurdu)", async () => {
    const fresh = await startTestServer({ now: { time: NOW, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    try {
      assert.deepEqual(indexes(server.app.store), indexes(fresh.app.store));
    } finally {
      await fresh.close();
    }
  });

  it("kilit (31.10.2026) aynen; Mutabakat Testi YEŞİL (kilit izi — kilitli dönem değişmedi)", async () => {
    assert.equal(server.app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").value, OLD.kilit);
    const res = await client.get("/api/workspace/ledger/integrity");
    assert.equal(res.status, 200);
    assert.equal(res.data.data.ok, true, JSON.stringify(res.data.data.failures || res.data.data).slice(0, 900));
  });

  it("evrak ekranı: her evrakın durumu ve olay sayısı v2.5.0'daki gibi", async () => {
    const want = new Map();
    for (const row of OLD.olaylar) want.set(row.chequeId, { last: row.toStatus, count: (want.get(row.chequeId)?.count || 0) + 1 });
    for (const [key, id] of Object.entries(OLD.evraklar)) {
      const res = await client.get(`/api/workspace/cheques/${id}`);
      assert.equal(res.status, 200, key);
      const card = res.data.data;
      assert.equal(card.status, want.get(id).last, `${key} durum`);
      assert.equal(card.events.length, want.get(id).count, `${key} olay sayısı`);
    }
  });

  it("aynı dosya yeniden açılınca göç koşmaz (applied boş), olaylar aynı", async () => {
    await server.close();
    server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), now: { time: NOW, fixed: true }, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" } });
    client = await loginAdmin(server);
    assert.equal(server.app.store.get("PRAGMA user_version").user_version, 73); // 2.5.2 D4a TUR 6 — BEKLENTİ BİLEREK DEĞİŞTİ (göç 60–63 eklendi (kayıt tahsilatı açılışı, ürün kartı fiyat geçmişi, BM-6 devir_role, KDV Özeti detayı)); 2.5.2 D4a tur 2 — BEKLENTİ BİLEREK DEĞİŞTİ (göç 58 / 59) — KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68 — iadenin kestiği taksit kaydı). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    assert.equal(server.app.store.get("SELECT COUNT(*) AS n FROM cheque_events").n, OLD.olaylar.length);
  });
});
