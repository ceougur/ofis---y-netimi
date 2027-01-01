// 2.5.2 KTA-POS2 — göç 67 (BAŞ MİMAR KARARI, görev metni docs/devir/2.5.2-DEVAM/ktapos2-istem.txt; tasarım ktapos2-tasarim.md §2): bekleyen POS izinin rolü kayıt tahsilatına
// (payments.devir_run + devir_role) ve stok satışına (stock_moves.devir_role) gelir; kısmen taşınan satışın bütünü pos_sales.devir_base'te (S-KTAPOS-1 = B). Hepsi NOT NULL DEFAULT '' —
// devirsiz dosyada her satır '' (okuyucu süzgeci 'devir_role = ''' hiçbir satırı dışlamaz). ESKİ SÜRÜM: v2.4.4 → v2.5.1'in GERÇEK koduyla üretilmiş dosya (test/fixtures/ktapos2-v251)
// bu sürümün koduyla açılır: göç zinciri 54 → 67, satırlar ve Mutabakat değişmez.
// DERS 59: göçü olmayan taban 'no such column' / beklenen sütun listesinde ayrışır; NULL'a izin veren ya da varsayılanı '' olmayan göç sütun tanımında ve eski satırların okunmasında
// ayrışır; tam (kısmi olmayan) dizin dizin tanımında ayrışır.
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { LATEST_VERSION, MIGRATIONS } from "../server/lib/migrations.mjs";
import { boot, must } from "./banka-210-ortak.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "ktapos2-v251");
const NOW = { time: "2027-01-05T10:00:00+03:00", fixed: true };
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const col = (store, table, name) => store.all(`PRAGMA table_info(${table})`).filter(row => row.name === name).map(row => `${row.name}:${row.type}:${row.notnull}:${row.dflt_value ?? ""}`);
const indexes = store => store.all("SELECT name, sql FROM sqlite_master WHERE type = 'index' AND name IN ('idx_stock_moves_devir_role', 'idx_payments_devir_run', 'idx_payments_devir_role') ORDER BY name").map(row => [row.name, String(row.sql).replace(/\s+/g, " ")]);

function checkSchema(store) {
  assert.deepEqual(col(store, "stock_moves", "devir_role"), ["devir_role:TEXT:1:''"]);
  assert.deepEqual(col(store, "payments", "devir_run"), ["devir_run:TEXT:1:''"]);
  assert.deepEqual(col(store, "payments", "devir_role"), ["devir_role:TEXT:1:''"]);
  assert.deepEqual(col(store, "pos_sales", "devir_base"), ["devir_base:TEXT:1:''"]);
  const idx = indexes(store);
  assert.deepEqual(idx.map(row => row[0]), ["idx_payments_devir_role", "idx_payments_devir_run", "idx_stock_moves_devir_role"]);
  for (const [name, sql] of idx) assert.match(sql, / WHERE devir_r(un|ole) <> ''$/, `${name} kısmi dizin`);
}

describe("KTA-POS2 — göç 67 (yeni dosya)", () => {
  let side;
  before(async () => {
    side = await boot({ now: NOW, env: ENV });
  });
  after(async () => {
    await side?.server.close().catch(() => {});
  });
  it("son göç 67; adı; sütunlar NOT NULL DEFAULT '' ve dizinler kısmi", () => {
    assert.equal(LATEST_VERSION, 73); // 2.5.3 P1 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 68 (iadenin kestiği taksit kaydı — F-5 = A). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    const own = MIGRATIONS.find(item => item.version === 67);
    assert.match(own.name, /POS/);
    assert.equal(side.store.get("PRAGMA user_version").user_version, 73); // 2.5.3 P1 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 68 (iadenin kestiği taksit kaydı — F-5 = A). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    checkSchema(side.store);
  });
});

describe("KTA-POS2 — göç 67: v2.4.4 → v2.5.1'in GERÇEK kodundan dosya zincirleme göçle açılır; satırlar, Mutabakat, POS ve stok okumaları değişmez", () => {
  let side;
  let root;
  const facts = JSON.parse(readFileSync(path.join(DIR, "v251.json"), "utf8"));
  before(async () => {
    root = mkdtempSync(path.join(tmpdir(), "ktapos2-goc-"));
    const dataDir = path.join(root, "data");
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
    copyFileSync(path.join(DIR, "sirketler.json"), path.join(dataDir, "sirketler.json"));
    side = await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV });
  });
  after(async () => {
    await side?.server.close().catch(() => {});
    if (root) rmSync(root, { recursive: true, force: true });
  });

  it("göç zinciri v2.5.1'in sürümünden (54) 67'ye; şema yeni dosyayla aynı", () => {
    assert.deepEqual(facts.kod, ["v2.4.4", "v2.5.1"]);
    assert.equal(facts.surum, 54);
    assert.equal(side.store.get("PRAGMA user_version").user_version, 73); // 2.5.3 P1 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 68 (iadenin kestiği taksit kaydı — F-5 = A). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    checkSchema(side.store);
  });

  it("eski satırlar: sayılar aynı, yeni sütunlar '' (iz değil, taban yok); bekleyen POS kayıtları aynı", () => {
    for (const [table, n] of Object.entries(facts.sayilar)) assert.equal(side.store.get(`SELECT COUNT(*) AS n FROM ${table}`).n, n, table);
    assert.equal(side.store.get("SELECT COUNT(*) AS n FROM payments WHERE devir_run <> '' OR devir_role <> ''").n, 0);
    assert.equal(side.store.get("SELECT COUNT(*) AS n FROM stock_moves WHERE devir_role <> ''").n, 0);
    assert.equal(side.store.get("SELECT COUNT(*) AS n FROM pos_sales WHERE devir_base <> ''").n, 0);
    const bekleyen = side.store.all("SELECT s.kind, s.gross_minor AS gross, (SELECT COUNT(*) FROM pos_items i WHERE i.sale_id = s.id AND i.status = 'settled' AND i.settled_on <= '2026-12-31') AS gecmis FROM pos_sales s WHERE s.date <= '2026-12-31' AND EXISTS (SELECT 1 FROM pos_items i WHERE i.sale_id = s.id AND (i.status = 'pending' OR i.settled_on > '2026-12-31')) ORDER BY s.date, s.gross_minor").map(row => ({ ...row }));
    assert.deepEqual(bekleyen, facts.bekleyen);
  });

  it("Mutabakat yeşil (v2.5.1'de de yeşildi); Stok Listesi ve kayıt tahsilatları göçten etkilenmez (süzgeç '' satırları dışlamaz)", async () => {
    assert.equal(facts.mutabakat, true);
    const mut = await must("Mutabakat", side.api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual(mut.checks.filter(check => check.ok === false).map(check => check.code), []);
    const stok = await must("Stok Listesi", side.api.get("/api/workspace/stock"));
    assert.deepEqual(Object.fromEntries(stok.items.map(row => [row.name, Number(row.qty)])), { Kağıt: 16, Toner: 5 });
    const rapor = await must("Kayıt Tahsilatları", side.api.get("/api/workspace/report-center/kayit-tahsilatlari?from=2026-01-01&to=2026-12-31"));
    assert.equal((rapor.rows || []).length, 2);
    assert.ok((rapor.summary || []).some(row => String(row[1]) === "2.300,00 TL"), JSON.stringify(rapor.summary));
  });
});
