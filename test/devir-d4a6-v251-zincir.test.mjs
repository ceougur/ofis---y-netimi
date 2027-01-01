// 2.5.2 D4a TUR 6 — İş 5 (D4a TUR 3 İş 9; BM-K4A-2 — kullanıcı 03.12.2026: "BİZ ŞUAN 2.5.1 SÜRÜMÜNÜ KULLANIYORUZ"): v2.5.1'in GERÇEK koduyla, kendi API'siyle üretilmiş bir yıl verisi
// (test/fixtures/d4a6-v251 — üretici uret.mjs.txt; cariler, taksit kartı, Excel kartı, fatura, evrak, banka / POS, şüpheli, stok, kayıt tahsilatı) bu turun koduyla açılınca göç 55–63
// ZİNCİRLEME koşar; Mutabakat yeşil kalır, satır sayıları aynen. Sonra programın KENDİ devri (kuru koşu + takaslı devir; ölçüm şartı ATLANMAZ) biter ve devirli dosyanın okumaları
// (Cari Listesi, cari kartları, faturalar, Vade Takip, Ocak'ın Tahsilat / Kasa raporu, Ocak'ın KDV Özeti, stok) aynı fikstürden açılmış DEVİRSİZ dosyanınkiyle AYNI (kâhin: programın
// devirsiz sayıları; ders 5). Sayılar veri tabanından ve yanıt gövdesinden (ders 3); iki TZ'de koşulur.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { removeTestDir } from "./helpers.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(HERE, "fixtures", "d4a6-v251");
const OLD = JSON.parse(readFileSync(path.join(DIR, "v251.json"), "utf8"));
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const JAN = "from=2027-01-01&to=2027-01-31";
const roots = [];

async function open() {
  const root = mkdtempSync(path.join(tmpdir(), "d4a6-v251-"));
  roots.push(root);
  const dataDir = path.join(root, "data");
  mkdirSync(dataDir, { recursive: true });
  writeFileSync(path.join(dataDir, "destekofis.sqlite"), gunzipSync(readFileSync(path.join(DIR, "destekofis.sqlite.gz"))));
  return { root, side: await boot({ dataDir, backupDir: path.join(root, "backups"), now: NOW, env: ENV }) };
}

/** Ada göre (kimliksiz) okumalar — devirli ve devirsiz dosyada aynı olmalı. */
async function snapshot(api) {
  const list = await must("Cari Listesi", api.get("/api/workspace/accounts?status=all&limit=5000"));
  const cari = {};
  for (const a of list.accounts) {
    const detail = await must("cari kartı", api.get(`/api/workspace/accounts/${a.id}`));
    const t = detail.totals || {};
    const faturalar = [];
    for (const row of (await must("faturalar", api.get(`/api/workspace/invoices?account=${a.id}&limit=50`))).invoices || []) {
      const view = await must("fatura", api.get(`/api/workspace/invoices/${row.id}`));
      // ≤K faturalar devirli dosyada arşivdedir (yerlerinde devir kalemi — bakiye / gecikmiş sayıları yukarıda karşılaştırılır); yalnız K sonrası faturalar iki dosyada da listede.
      if (String(view.issueDate || row.issueDate || "") <= "2026-12-31") continue;
      faturalar.push([view.number, view.payState, view.paid, view.open]);
    }
    cari[a.name] = { bakiye: a.balance, gecikmis: a.overdue, gecikmisAdet: a.overdueCount, kartBakiye: t.balance, kartGecikmis: t.overdueDebt, faturalar };
  }
  const dues = await must("Vade Takip", api.get("/api/workspace/dues"));
  const takvim = (dues.items || []).filter(item => ["invoice", "account", "plan"].includes(item.source)).map(item => `${item.person}|${item.dueDate ?? item.date}|${item.amount ?? item.remaining}|${item.state ?? ""}`).sort();
  const report = async id => {
    const r = await must(id, api.get(`/api/workspace/report-center/${id}?${JAN}`));
    return { satir: (r.rows || []).length, ozet: r.summary };
  };
  const stok = (await must("stok", api.get("/api/workspace/stock"))).items?.map(item => [item.name, item.qty, item.value ?? item.stockValue ?? null]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  return { cari, takvim, tahsilat: await report("cari-tahsilat"), kasa: await report("kasa-hareketleri"), kdv: await report("kdv-ozeti"), stok };
}

describe("D4a TUR 6 — İş 5: v2.5.1'in GERÇEK verisinde zincirleme göç (54 → 63) ve devir: devirli = devirsiz", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let dry;
  let done;
  before(async () => {
    assert.equal(OLD.kod, "v2.5.1", "ön koşul: fikstür v2.5.1'in gerçek koduyla üretildi");
    assert.equal(OLD.surum, 54, "ön koşul: dosya şeması 54");
    assert.equal(OLD.mutabakat, true, "ön koşul: v2.5.1'de Mutabakat yeşil");
    devirsiz = await open();
    kaynak = await open();
    dry = await applyDry(kaynak.side.api, { option: "borc-alacak" });
    done = await takas(kaynak.side.api);
    if (done.job.state === "done") devirli = await restart(kaynak.side);
  });
  after(async () => {
    for (const side of [devirli, kaynak?.side, devirsiz?.side]) await side?.server?.app?.close?.().catch?.(() => {});
    for (const root of roots) removeTestDir(root);
  });

  it("göç: şema 63; göç öncesi yedek alındı; satır sayıları aynen; yeni tablolar boş; Mutabakat yeşil (devirsiz dosya)", async () => {
    const store = devirsiz.side.store;
    assert.equal(store.get("PRAGMA user_version").user_version, 73); // KTA-POS2: BEKLENTİ BİLEREK DEĞİŞTİ (göç 67 — bekleyen POS izinin rolü) — 2.5.3 P1: BEKLENTİ BİLEREK DEĞİŞTİ (göç 68 — iadenin kestiği taksit kaydı). — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    const names = readdirSync(path.join(devirsiz.root, "backups"), { recursive: true }).map(String);
    assert.ok(names.some(name => name.includes("pre-migration-v73")), `göç öncesi yedek: ${names.join(", ")}`); // 2.5.3 P1 — BEKLENTİ BİLEREK DEĞİŞTİ: göç 68. — 2.5.5: BEKLENTİ BİLEREK DEĞİŞTİ (göç 69 — sürümün yeni alanları ve devir_history). — 2.5.7: BEKLENTİ BİLEREK DEĞİŞTİ (göç 70 — Hata Kaydı; KOD-GOREVI §3 tek göç) — 2.5.8: BEKLENTİ BİLEREK DEĞİŞTİ (göç 71 — Teklif ve Sipariş) — 2.5.8: göç 72 (Değersiz satırının düştüğü borçlar), 73 (eski tekrar işareti)
    for (const [table, n] of Object.entries(OLD.sayilar)) assert.equal(store.get(`SELECT COUNT(*) AS n FROM ${table}`).n, n, `${table} satır sayısı`);
    for (const table of ["vat_openings", "archive_refs", "payment_openings", "stock_price_history", "vat_invoice_openings"]) assert.equal(store.get(`SELECT COUNT(*) AS n FROM ${table}`).n, 0, `${table} boş`);
    assert.equal(store.get("SELECT COUNT(*) AS n FROM account_entries WHERE devir_role <> ''").n, 0, "devir_role boş");
    const integrity = await must("Mutabakat", devirsiz.side.api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual((integrity.checks || []).filter(check => !check.ok).map(check => check.code), []);
  });

  it("devir: kuru koşu ve takaslı devir 'done' (ölçüm şartı atlanmadan); bütün değişmezler tutar", () => {
    assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 900));
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 1500));
    const bad = (done.job.sonuc?.degismezler || []).filter(row => !row.ok).map(row => row.kod);
    assert.deepEqual(bad, []);
  });

  it("devirli dosya: yeni yılın Mutabakat'ı yeşil; okumalar devirsiz dosyayla AYNI", async () => {
    assert.ok(devirli, "takaslı devir bitmedi");
    const integrity = await must("Mutabakat (devirli)", devirli.api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual((integrity.checks || []).filter(check => !check.ok).map(check => check.code), []);
    const want = await snapshot(devirsiz.side.api);
    const got = await snapshot(devirli.api);
    assert.ok(Object.keys(want.cari).length >= 7, "ön koşul: cariler okundu");
    assert.deepEqual(got.cari, want.cari, "Cari Listesi + kart + faturalar");
    assert.deepEqual(got.takvim, want.takvim, "Vade Takip");
    assert.deepEqual(got.tahsilat, want.tahsilat, "Ocak Tahsilat raporu");
    assert.deepEqual(got.kasa, want.kasa, "Ocak Kasa raporu");
    assert.deepEqual(got.kdv, want.kdv, "Ocak KDV Özeti");
    assert.deepEqual(got.stok, want.stok, "stok listesi");
  });
});
