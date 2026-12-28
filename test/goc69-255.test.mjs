// 2.5.5 ORTAK ZEMİN Z1 (docs/devir/2.5.5-DEVAM/zemin-girdi.md) — göç 69: sürümün bütün paketlerinin yeni alanları ve devrin borç sırası geçmişi (devir_history) TEK adımda, yalnız ekleyici.
// ESKİ SÜRÜM: 2.5.4'ün GERÇEK koduyla, kendi API'sinden üretilmiş yıl dosyası (açık / taksitli / iptal edilmiş fatura, alış, ödeme, Alacak Yaz, şüpheli, değersiz) bu sürümle açılır: göçten önce
// yedek alınır, hiçbir eski satır ve hiçbir sayı değişmez, yeni alanlar 'kullanılmıyor' değerindedir.
// DERS 59 — hangi yanlış kod bu testi geçerdi? expense_open_minor'ı 0 ile açan göç (her ödeme Gider Ödemesi sayılırdı) sütun tanımında ve eski satırların okunmasında; eski iptale tarih yazan göç
// cancel_date denetiminde; tam (kısmi olmayan) dizin dizin tanımında; geçmişin gününü devredilen yılın son günü sayan kural (yeni devrin kendi satırını budardı) son bölümde kırmızı olur.
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { after, before, describe, it } from "node:test";
import { createStore } from "../server/lib/db.mjs";
import { LATEST_VERSION, MIGRATIONS, runMigrations } from "../server/lib/migrations.mjs";
import { pruneArchive, pruneNewYear, tableCountsOf } from "../server/lib/devir/apply.mjs";
import { CURRENT, bootVersion, tagsAvailable } from "./guvenilirlik/surumler.mjs";
import { acik, islemler, saat, taksit } from "./fixtures/para-254-ortak.mjs";
import { ROOT } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

// v2.5.4 etiketi yayınla birlikte konur; o zamana kadar yayımlanan kodun kendisi (ana dalda).
const ESKI = tagsAvailable(["v2.5.4"]) ? "v2.5.4" : "ace3aad17";
const YENI = { account_entries: ["gl_reason", "expense_open_minor", "vat_minor", "vat_detail"], accounts: ["expense_default"], invoices: ["cancel_date"] };
const sutun = (store, table, name) => store.all(`PRAGMA table_info(${table})`).filter(row => row.name === name).map(row => `${row.type}:${row.notnull}:${row.dflt_value ?? ""}`).join();
const dizin = store => store.all("SELECT name, sql FROM sqlite_master WHERE type = 'index' AND name IN ('idx_account_entries_gl_reason', 'idx_account_entries_vat_minor', 'idx_invoices_cancel_date') ORDER BY name").map(row => `${row.name} ${/ WHERE (.*)$/.exec(row.sql)?.[1] || "KISMİ DEĞİL"}`);
const goclu = () => {
  const store = createStore(new DatabaseSync(":memory:"));
  runMigrations(store);
  return store;
};
function semaDenetimi(store) {
  assert.equal(store.get("PRAGMA user_version").user_version, LATEST_VERSION); // 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç)
  assert.deepEqual(YENI.account_entries.map(name => sutun(store, "account_entries", name)), ["TEXT:1:''", "INTEGER:1:-1", "INTEGER:1:0", "TEXT:1:''"]);
  assert.equal(sutun(store, "accounts", "expense_default"), "TEXT:1:''");
  assert.equal(sutun(store, "invoices", "cancel_date"), "TEXT:1:''");
  assert.deepEqual(dizin(store), ["idx_account_entries_gl_reason gl_reason <> ''", "idx_account_entries_vat_minor vat_minor > 0", "idx_invoices_cancel_date cancel_date <> ''"]);
  assert.deepEqual(store.all("PRAGMA table_info(devir_history)").map(row => `${row.name}:${row.type}:${row.notnull}:${row.pk}`), ["account_id:TEXT:1:1", "year:TEXT:1:2", "run_id:TEXT:1:0", "data:TEXT:1:0", "created_at:TEXT:1:0"]);
  assert.equal(store.get("SELECT COUNT(*) AS n FROM devir_history").n, 0);
}
/** Dosyanın bütün tabloları, yalnız verilen sütunlarla (salt okunur; açık programın yanında). */
function dokum(file, sutunlar = null) {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const out = {};
    for (const { name } of db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all()) {
      const cols = sutunlar ? sutunlar[name]?.cols : db.prepare(`PRAGMA table_info("${name}")`).all().map(row => row.name);
      if (cols) out[name] = { cols, rows: db.prepare(`SELECT ${cols.map(col => `"${col}"`).join(", ")} FROM "${name}"`).all().map(row => JSON.stringify(Object.values(row))).sort() };
    }
    return out;
  } finally {
    db.close();
  }
}

describe("2.5.5 göç 69 — yeni dosya", () => {
  it("göç 69: sütunların türü, varsayılanı, kısmi dizinler ve devir_history", () => {
    assert.ok(LATEST_VERSION >= 69); // 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (son göç 70)
    assert.equal(MIGRATIONS.filter(item => item.version === 69).length, 1, "2.5.5'in bütün alanları tek adımda");
    semaDenetimi(goclu());
  });
  it("devir_history'de cari ve yıl başına tek satır; boş alan yazılamaz", () => {
    const store = goclu();
    const yaz = (...row) => store.raw("test", () => store.run("INSERT INTO devir_history (account_id, year, run_id, data, created_at) VALUES (?, ?, ?, ?, ?)", ...row));
    yaz("c1", "2026", "devir-2026-aaaaaaaa", "x", "2027-01-05T09:00:00Z");
    assert.throws(() => yaz("c1", "2026", "devir-2026-bbbbbbbb", "y", "2027-01-05T09:00:00Z"), /UNIQUE/);
    assert.throws(() => yaz("c2", "2026", "devir-2026-aaaaaaaa", null, "2027-01-05T09:00:00Z"), /NOT NULL/);
  });
});

describe(`2.5.5 göç 69 — 2.5.4'ün gerçek koduyla (${ESKI}) üretilmiş dosya: satırlar ve sayılar değişmez`, () => {
  const dirs = {};
  let side;
  let once;
  const okunan = {};
  const kim = {};
  const oku = async o => {
    const { trial } = await o.ok("mizan", o.api.get(o.w("ledger")));
    return {
      cariler: { ayse: await o.oku(kim.ayse), berk: await o.oku(kim.berk), toptanci: await o.oku(kim.toptanci) },
      mizan: Object.fromEntries(trial.accounts.map(row => [row.code, Math.round(row.balance * 100)])),
    };
  };
  before(async () => {
    dirs.kok = mkdtempSync(path.join(tmpdir(), "goc69-"));
    dirs.dataDir = path.join(dirs.kok, "data");
    dirs.backupDir = path.join(dirs.kok, "backups");
    const s = saat("2026-03-10");
    const eski = await bootVersion(ESKI, { dataDir: dirs.dataDir, backupDir: dirs.backupDir, now: s.now });
    try {
      const o = islemler(await eski.login(), ROOT);
      kim.ayse = await o.cari("Ayşe Zemin");
      kim.berk = await o.cari("Berk Zemin");
      kim.toptanci = await o.cari("Zemin Toptancı", "supplier");
      await o.fatura(kim.ayse, "2026-03-10", 4, acik);
      const iptal = await o.fatura(kim.ayse, "2026-03-10", 1, acik);
      await o.fatura(kim.toptanci, "2026-03-10", 2, acik, { fiyat: 250, kind: "purchase" });
      s.gun("2026-04-12");
      await o.iptal(iptal.id);
      await o.fatura(kim.berk, "2026-04-12", 3, taksit(3));
      await o.kayit(kim.toptanci, "out", 120, "2026-04-12");
      await o.kayit(kim.ayse, "credit", 50, "2026-04-12");
      await o.supheli(kim.ayse, 700, "2026-04-12");
      s.gun("2026-05-20");
      await o.degersiz(kim.ayse, 100, "2026-05-20");
      await o.karttan(kim.berk, 80, "2026-05-20");
      okunan.once = await oku(o);
    } finally {
      await eski.close();
    }
    once = dokum(path.join(dirs.dataDir, "destekofis.sqlite"));
    side = await bootVersion(CURRENT, { dataDir: dirs.dataDir, backupDir: dirs.backupDir, now: s.now });
  });
  after(async () => {
    await side?.close().catch(() => {});
    if (dirs.kok) removeTestDir(dirs.kok);
  });

  it("göç 69 uygulandı, önce tam yedek alındı; şema yeni dosyayla aynı", () => {
    semaDenetimi(side.app.store);
    const adlar = readdirSync(dirs.backupDir, { recursive: true }).map(String);
    assert.ok(adlar.some(name => name.includes(`pre-migration-v${LATEST_VERSION}`)), adlar.join(", "));
  });

  it("eski satırların hepsi aynı; yalnız açılışın yazdığı tablolar değişebilir", () => {
    const sonra = dokum(path.join(dirs.dataDir, "destekofis.sqlite"), once);
    assert.ok(Object.values(once).reduce((n, tablo) => n + tablo.rows.length, 0) > 60, "dosya dolu");
    const degisen = Object.keys(once).filter(name => JSON.stringify(once[name].rows) !== JSON.stringify(sonra[name]?.rows));
    assert.deepEqual(degisen.filter(name => !["settings", "integrity_log", "audit_events"].includes(name)), []);
  });

  it("yeni alanlar 'kullanılmıyor' değerinde: ödeme Gider Ödemesi değil, eski iptal deftere girmez, değersiz satırda KDV payı yok", () => {
    const { store } = side.app;
    assert.deepEqual({ ...store.get("SELECT COUNT(*) AS n, MIN(expense_open_minor) AS a, MAX(expense_open_minor) AS b, SUM(vat_minor) AS v, SUM(gl_reason <> '' OR vat_detail <> '') AS d FROM account_entries") }, { n: store.get("SELECT COUNT(*) AS n FROM account_entries").n, a: -1, b: -1, v: 0, d: 0 });
    assert.ok(store.get("SELECT COUNT(*) AS n FROM account_entries").n >= 5, "ön koşul: cari hareketleri dolu");
    assert.deepEqual(store.all("SELECT status, cancel_date AS gun FROM invoices WHERE status = 'cancelled'").map(row => ({ ...row })), [{ status: "cancelled", gun: "" }]);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM accounts WHERE expense_default <> ''").n, 0);
  });

  it("cari bakiyeleri, Gecikmiş Borç, taksitler, şüpheli ve hesap mizanı 2.5.4'ün okuduğuyla aynı; Mutabakat yeşil", async () => {
    const o = islemler(await side.login(), ROOT);
    okunan.sonra = await oku(o);
    assert.deepEqual(okunan.sonra, okunan.once);
    assert.equal(okunan.once.cariler.ayse.bakiye, 105000, "ön koşul: 1.200 − 50 − 100");
    assert.equal(okunan.once.cariler.berk.bakiye, 82000, "ön koşul: 900 − 80");
    assert.ok(Object.keys(okunan.once.mizan).length >= 6, `mizan dolu: ${Object.keys(okunan.once.mizan)}`);
    await o.mutabakat("göçten sonra");
  });
});

describe("2.5.5 göç 69 — devir_history sıradan devirde taşınmaz: önceki devrin satırı arşivde kalır, yeni yılda budanır; yeni devrin satırı yeni yılda durur", () => {
  const K = "2027-12-31";
  const dolu = () => {
    const store = goclu();
    store.raw("test", () => {
      for (const [cari, yil] of [["c1", "2026"], ["c2", "2026"], ["c1", "2027"]]) store.run("INSERT INTO devir_history (account_id, year, run_id, data, created_at) VALUES (?, ?, ?, 'x', 'x')", cari, yil, `devir-${yil}-aaaaaaaa`);
    });
    return store;
  };
  const satirlar = store => store.all("SELECT account_id || ' ' || year AS s FROM devir_history ORDER BY s").map(row => row.s);
  const calis = (store, is) => store.tx(() => store.raw("test", is));

  it("sayım: 2026 devrinin iki satırı kesim gününden önce, 2027 devrininki sonra", () => {
    assert.deepEqual(tableCountsOf(dolu(), K).devir_history, { toplam: 3, kOncesi: 2, kSonrasi: 1 });
  });
  it("arşiv", () => {
    const store = dolu();
    const out = calis(store, () => pruneArchive(store, K));
    assert.equal(out.devir_history, 1);
    assert.deepEqual(satirlar(store), ["c1 2026", "c2 2026"]);
  });
  it("yeni yıl", () => {
    const store = dolu();
    const out = calis(store, () => pruneNewYear(store, K, { newYear: {} }));
    assert.equal(out.devir_history, 2);
    assert.deepEqual(satirlar(store), ["c1 2027"]);
  });
});
