// 2.5.2 D4a TUR 2 — göç 58 (G-3: KDV açılışının dönem boyutu, vat_openings) ve 59 (G-4: arşiv başvurusu, archive_refs); iki tablonun devir planı sınıfı (plan-reader DEVIR_TABLE_CLASSES)
// ve uygulayıcı kuralı (apply APPLY_RULES) göçle AYNI commit'te (BM-D4A1-1 = A). Tasarım: docs/devir/2.5.2-DEVAM/d4a2-tasarim.md §2. ESKİ SÜRÜM: v2.5.0'ın GERÇEK koduyla, kendi
// API'sinden üretilmiş dosya (test/fixtures/d4a1-v250 — D4a tur 1'in fikstürü) zincirleme 54 → 59; Mutabakat bozulmaz, iki tablo boş.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { LATEST_VERSION, MIGRATIONS } from "../server/lib/migrations.mjs";
import { DEVIR_TABLE_CLASSES } from "../server/lib/devir/plan-reader.mjs";
import { APPLY_RULES, tableRuleProblems } from "../server/lib/devir/apply.mjs";
import { loginAdmin, removeTestDir, startTestServer } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "d4a1-v250");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v250.json"), "utf8"));
const NOW = "2026-11-25T10:00:00+03:00";
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const cols = (store, table) => store.all(`PRAGMA table_info(${table})`).map(row => `${row.name}:${row.type}:${row.notnull}:${row.dflt_value ?? ""}:${row.pk}`);
const schemaOf = store => store.all("SELECT type, name, sql FROM sqlite_master WHERE name IN ('vat_openings', 'archive_refs') OR tbl_name IN ('vat_openings', 'archive_refs') ORDER BY type, name");

describe("D4a tur 2 — göç 58 / 59 (yeni dosya)", () => {
  let server;
  before(async () => {
    server = await startTestServer({ now: { time: NOW, fixed: true }, env: ENV });
  });
  after(() => server?.close());

  it("son göç 63; 58 / 59 adları ve sırası", () => {
    // 2.5.2 D4a TUR 6 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 60–63 eklendi (kayıt tahsilatı açılışı, ürün kartı fiyat geçmişi, BM-6 devir_role, KDV Özeti detayı); 58 / 59'un sırası ve adları aynı.
    assert.equal(LATEST_VERSION, 73); // KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67 — bekleyen POS izinin rolü) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68 — iadenin kestiği taksit kaydı). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    const own = MIGRATIONS.filter(item => item.version === 58 || item.version === 59);
    assert.deepEqual(own.map(item => item.version), [58, 59]);
    assert.match(own[0].name, /G-3 KDV açılışının dönem boyutu/);
    assert.match(own[1].name, /G-4 arşiv başvurusu/);
    assert.equal(server.app.store.get("PRAGMA user_version").user_version, 73); // KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67 — bekleyen POS izinin rolü) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68 — iadenin kestiği taksit kaydı). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
  });

  it("G-3 vat_openings ve G-4 archive_refs: sütunlar, dizinler; boş", () => {
    const store = server.app.store;
    assert.deepEqual(cols(store, "vat_openings"), ["id:TEXT:0::1", "account:TEXT:1::0", "period:TEXT:1:'':0", "minor:INTEGER:1::0", "date:TEXT:1::0", "devir_run:TEXT:1:'':0", "created_at:TEXT:1::0"]);
    assert.deepEqual(cols(store, "archive_refs"), ["id:TEXT:0::1", "devir_run:TEXT:1::0", "src_table:TEXT:1::0", "src_id:TEXT:1::0", "field:TEXT:1::0", "year:TEXT:1::0", "doc_no:TEXT:1:'':0", "doc_date:TEXT:1:'':0", "archive_id:TEXT:1:'':0", "created_at:TEXT:1::0"]);
    const idx = store.all("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name IN ('vat_openings', 'archive_refs') AND sql IS NOT NULL ORDER BY name").map(row => row.name);
    assert.deepEqual(idx, ["idx_archive_refs_src", "idx_vat_openings_account"]);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM vat_openings").n, 0);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM archive_refs").n, 0);
  });

  it("devir sınıflaması: plan B / D, uygulayıcı budanır / aynen; şemanın HER tablosu iki listede (sınıfsız / kuralsız yok)", () => {
    assert.deepEqual(DEVIR_TABLE_CLASSES.vat_openings, { sinif: "B", date: "date" });
    assert.deepEqual(DEVIR_TABLE_CLASSES.archive_refs, { sinif: "D" });
    assert.deepEqual(APPLY_RULES.vat_openings, { arsiv: "budanir", yeniYil: "budanir" });
    assert.deepEqual(APPLY_RULES.archive_refs, { arsiv: "aynen", yeniYil: "aynen" });
    const tables = server.app.store.all("SELECT name FROM sqlite_master WHERE type = 'table'").map(row => row.name);
    const problems = tableRuleProblems(tables);
    assert.deepEqual([problems.kuralsiz, problems.sinifsiz], [[], []]);
  });

  it("eşgüçlü: 58 / 59 yeniden koşunca şema değişmez", () => {
    const store = server.app.store;
    const before = schemaOf(store);
    for (const migration of MIGRATIONS.slice(-2)) store.tx(() => migration.up(store, {}));
    assert.deepEqual(schemaOf(store), before);
  });
});

describe("D4a tur 2 — v2.5.0'ın GERÇEK verisinde zincirleme göç (54 → 59)", () => {
  let root;
  let server;
  let client;
  before(async () => {
    assert.equal(OLD.kod, "v2.5.0", "ön koşul: fikstür v2.5.0'ın gerçek koduyla üretildi");
    assert.equal(OLD.surum, 54, "ön koşul: dosya şeması 54");
    root = mkdtempSync(path.join(tmpdir(), "d4a2-goc-"));
    const dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
    server = await startTestServer({ dataDir, backupDir: path.join(root, "backups"), now: { time: NOW, fixed: true }, env: ENV });
    client = await loginAdmin(server);
  });
  after(async () => {
    await server?.close();
    if (root) removeTestDir(root);
  });

  it("şema 63; göç öncesi yedek alındı; iki yeni tablo boş; çek olayları aynen", () => {
    const store = server.app.store;
    // 2.5.2 D4a TUR 6 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 60–63 eklendi (kayıt tahsilatı açılışı, ürün kartı fiyat geçmişi, BM-6 devir_role, KDV Özeti detayı) (yedeğin adı son göçün numarasını taşır).
    assert.equal(store.get("PRAGMA user_version").user_version, 73); // KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67 — bekleyen POS izinin rolü) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68 — iadenin kestiği taksit kaydı). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    const names = readdirSync(path.join(root, "backups"), { recursive: true }).map(String);
    assert.ok(names.some(name => name.includes("pre-migration-v73")), `göç öncesi yedek: ${names.join(", ")}`); // 2.5.3 P1 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 68 (iadenin kestiği taksit kaydı — F-5 = A). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    assert.equal(store.get("SELECT COUNT(*) AS n FROM vat_openings").n, 0);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM archive_refs").n, 0);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM cheque_events").n, OLD.olaylar.length);
  });

  it("Mutabakat Testi YEŞİL (göç para okumasını değiştirmedi)", async () => {
    const res = await client.get("/api/workspace/ledger/integrity");
    assert.equal(res.status, 200);
    assert.equal(res.data.data.ok, true, JSON.stringify(res.data.data.failures || res.data.data).slice(0, 900));
  });
});
