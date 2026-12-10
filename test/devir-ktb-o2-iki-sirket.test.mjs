// 2.5.2 DEVİR KOD TURU B — (c) O2 İKİ ŞİRKET (D4c TUR 4 İş 10; TUR 13 'DOĞRULANMADI' AYNEN): aynı kurulumda devirsiz 001 + devirli 002. 002'de Şirket Verisini Sıfırla (iki kip:
// 'movements' = Tüm Hareketleri Sil, 'all' = Tümünü Sıfırla) → 001'in veri dosyası DEĞİŞMEZ (bütün tablolar satır satır; tek fark ortak katmanın işlem geçmişindeki 002 sıfırlama izi — tasarım), 002'nin devir / açılış tabloları 0, kilit F TABLOSU'ndaki gibi
// (devirli: kilit 03.01.2027 → devir tabanı 31.12.2026, yanıt { onceki, sonraki, devirTabani }, iz 'ledger.period.locked'); sıfırlamanın ZORUNLU yedeğinden geri yükleme → 002'nin sayıları
// (Cari Listesi, Hesap Mizanı, Ocak KDV Özeti, Mutabakat) sıfırlamadan önceki AYNI. Sıfırlamadan sonra Devri Geri Al'ın davranışı ve iletisi (d4c2-tasarim §A a3 — ölçülür; DEVİR NEDEN DURDU:
// iç kod / İngilizce yok). Veri programın KENDİ API'sinden (ders 17); sayılar veri tabanından ve yanıt gövdesinden (ders 3). 001 tabloları sunucu açıkken salt okunur bağlantıyla okunur (ders 48 — yol
// path.join, dosya adları Windows'ta geçerli).
// DERS 59 — hangi yanlış kod bu testi geçerdi? Sıfırlamayı 001'in dosyasına da uygulayan kod: 001 özeti + 001 Cari Listesi kırmızı (001'de bakiye 289). Açılış tablolarını silmeyen kod:
// 002 vat_openings / payment_openings sayısı kırmızı (sıfırlamadan önce ikisi > 0 — ön koşul; archive_refs / vat_invoice_openings bu veride 0). Kilidi kaldıran ya da kilit olayı yazmayan kod: kilit / iz kırmızı.
// Zorunlu yedeği sıfırlamadan SONRA alan kod: geri yüklenen sayılar 0 → kırmızı. Ayırt edemediği: yedek klasörünün adı (yalnız varlığı ve şirketi okunur).
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { integrityOf } from "./banka-210-ortak.mjs";
import { ROOT, K, NOW, at, basicScenario, boot, dataDigest, readAll, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { ADMIN_PASSWORD, liveOf, must, onBilgi, startGeriAl, waitUndo } from "./fixtures/devir-d4c1-ortak.mjs";

const sides = [];
after(async () => {
  for (const side of sides) await side.server.close().catch(() => {});
});
const OPENING_TABLES = ["vat_openings", "payment_openings", "vat_invoice_openings", "archive_refs"];
const INV = "/api/workspace/invoices";

/** 001 devirsiz + 002 devirli (programın kendi devri) — 002'de KDV devreden açılışı, kayıt tahsilatı açılışı ve açık alış faturası kalemi olur. */
async function setup() {
  const side = await boot({ now: NOW });
  sides.push(side);
  const api = side.api;
  await basicScenario(api, ROOT);
  const second = (await must("002", api.post("/api/companies", { name: "İkinci Devirli" }))).company;
  const c2 = second.id;
  const ids = await basicScenario(api, c2);
  const post = (label, url, body) => must(label, api.post(at(url, c2), body));
  const s = (await post("tedarikçi", "/api/workspace/accounts", { name: "O2 Tedarikçisi", type: "supplier" })).id;
  await post("Aralık alış", INV, { kind: "purchase", accountId: s, number: "O2-A12", issueDate: "2026-12-10", lines: [{ name: "Malzeme", qty: 1, unitPrice: 4000, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true });
  await post("Aralık satış", INV, { kind: "sale", accountId: ids.c, issueDate: "2026-12-11", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true });
  await post("Aralık mahsubu", "/api/workspace/tax/vat-offset", { month: "2026-12" }); // 391 200 − 191 800 → devreden 600 (190)
  await post("kayıt tahsilatı", "/api/workspace/cases/O2-1/payments", { amount: "1500", date: "2026-11-10", method: "cash", note: "Kasım", caseTitle: "O2 Kaydı" });
  await post("Ocak satış", INV, { kind: "sale", accountId: ids.c, issueDate: "2027-01-04", lines: [{ name: "Hizmet", qty: 1, unitPrice: 2000, discountRate: 0, vatRate: 20 }], payment: { rest: "open" }, force: true });
  const { job } = await takas(api, { company: c2 });
  assert.equal(job.state, "done", `002 devri: ${JSON.stringify(job.nedenler || job.error || {}).slice(0, 900)}`);
  return { side, api, second, job };
}

/** 002'nin (ya da 001'in) okunan sayıları — sıfırlamadan önce = geri yüklemeden sonra. */
async function numbers(api, company) {
  const get = (label, url) => must(label, api.get(at(url, company)));
  const cari = (await get("Cari Listesi", "/api/workspace/accounts?status=all")).accounts.map(row => [row.name, row.balance]).sort();
  const mizan = (await get("Hesap Mizanı", "/api/workspace/report-center/hesap-mizani?from=2027-01-01&to=2027-01-31")).rows;
  const kdv = await get("KDV Özeti", "/api/workspace/report-center/kdv-ozeti?from=2027-01-01&to=2027-01-31");
  const integrity = await must("Mutabakat", integrityOf({ get: url => api.get(at(url, company)) }).then(data => ({ status: 200, data })));
  return { cari, mizan, kdv: { rows: kdv.rows, summary: kdv.summary }, mutabakat: (integrity.checks || []).filter(check => !check.ok).map(check => check.code) };
}
/** Dosyanın bütün tabloları (satırlar JSON, sıralı) — 001'in satır satır karşılaştırması. */
function dumpOf(file) {
  const tables = readAll(file, "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map(row => row.name);
  return Object.fromEntries(tables.map(table => [table, readAll(file, `SELECT * FROM "${table}"`).map(row => JSON.stringify(row)).sort()]));
}
function dumpDiff(a, b) {
  const out = {};
  for (const table of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = new Set(a[table] || []);
    const y = new Set(b[table] || []);
    const added = [...y].filter(row => !x.has(row));
    const removed = [...x].filter(row => !y.has(row));
    if (!added.length && !removed.length) continue;
    const brief = row => {
      const value = JSON.parse(row);
      return table === "audit_events" ? [value.type, value.entity_id] : value;
    };
    out[table] = { eklenen: added.map(brief), silinen: removed.map(brief) };
  }
  return out;
}
const counts = (file, tables) => Object.fromEntries(tables.map(table => [table, readAll(file, `SELECT COUNT(*) AS n FROM ${table}`)[0].n]));
const lockEvents = file =>
  readAll(file, "SELECT type, payload_json AS p FROM audit_events WHERE entity_id = 'period' AND type IN ('ledger.period.locked', 'ledger.period.unlocked') ORDER BY rowid")
    .map(row => { const p = JSON.parse(row.p || "{}"); return [row.type, p.previous ?? null, p.lockedUntil ?? null]; });

describe("KTB (c) — O2 iki şirket: devirli 002'de Şirket Verisini Sıfırla; 001 değişmez; zorunlu yedekten geri yükleme; sıfırlamadan sonra Devri Geri Al", () => {
  for (const mode of ["movements", "all"]) {
    it(`${mode}: 001 dosyası değişmez; 002 açılış tabloları 0; kilit devir tabanında (F); zorunlu yedekten geri yükleme → 002 sayıları sıfırlamadan önceki AYNI`, { timeout: 300_000 }, async () => {
      const { side, api, second } = await setup();
      const live1 = side.server.app.config.dbPath;
      const live2 = liveOf(side, second.id);
      assert.notEqual(live1, live2, "ön koşul: iki ayrı veri dosyası");
      await must("002 kilit 03.01.2027", api.put(at("/api/admin/period-lock", second.id), { lockedUntil: "2027-01-03" }));
      assert.equal(readAll(live2, "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value, "2027-01-03", "ön koşul: 002 kilidi");
      const openingsBefore = counts(live2, OPENING_TABLES);
      for (const table of ["vat_openings", "payment_openings"]) assert.ok(openingsBefore[table] > 0, `ön koşul (ders 59): 002 ${table} dolu — ${JSON.stringify(openingsBefore)}`);
      assert.ok(readAll(live2, "SELECT COUNT(*) AS n FROM account_entries WHERE devir_run <> ''")[0].n > 0, "ön koşul: 002'de devir satırları var");
      const before2 = await numbers(api, second.id);
      assert.deepEqual(before2.mutabakat, [], "ön koşul: 002 Mutabakat yeşil");
      const before1 = await numbers(api, ROOT);
      assert.ok(before1.cari.length >= 1 && before1.cari.some(row => row[1] !== 0), `ön koşul: 001'de bakiyeli cari: ${JSON.stringify(before1.cari)}`);
      const dump1 = dumpOf(live1);
      const digest1 = dataDigest(live1);

      const reset = await must("002 sıfırla", api.post(`/api/companies/${second.id}/reset`, { mode, confirm: second.code, password: ADMIN_PASSWORD }));
      // 001: BÜTÜN tablolar satır satır AYNI; tek fark ortak katmanın işlem geçmişindeki 002 sıfırlama izi (lib/ledger-vouchers.mjs: "001'in dosyası ortak katmandır, BAŞKA şirketin
      // sıfırlaması oraya da 'company.reset' (entity = o şirket) yazar" — tasarım; dosya özeti bu yüzden bayt bayt aynı OLAMAZ, KTB raporu O2 tablosu).
      assert.deepEqual(dumpDiff(dump1, dumpOf(live1)), { audit_events: { eklenen: [["company.reset", second.id]], silinen: [] } }, "001'de yalnız 002'nin sıfırlama izi eklendi");
      assert.equal(dataDigest(live1), digest1, "001 mantıksal özet aynı");
      assert.deepEqual(await numbers(api, ROOT), before1, "001 okumaları aynı");
      // 002: açılış / devir tabloları 0; kilit F TABLOSU'ndaki gibi.
      assert.deepEqual(counts(live2, OPENING_TABLES), Object.fromEntries(OPENING_TABLES.map(table => [table, 0])), "002 açılış tabloları");
      assert.equal(readAll(live2, "SELECT COUNT(*) AS n FROM account_entries")[0].n, 0, "002 cari hareketleri");
      assert.deepEqual(reset.kilit, { onceki: "2027-01-03", sonraki: K, devirTabani: K });
      assert.equal(reset.unlocked, "");
      assert.equal(readAll(live2, "SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")[0]?.value, K, "002 kilidi devir tabanında");
      assert.deepEqual(lockEvents(live2), [["ledger.period.locked", "2027-01-03", K]]);
      assert.ok(reset.backup, "zorunlu yedek adı yanıtta");
      assert.deepEqual((await numbers(api, second.id)).mutabakat, [], "sıfırlanan 002'nin Mutabakat'ı yeşil");

      // Zorunlu yedekten geri yükleme → 002'nin sayıları sıfırlamadan önceki AYNI; 001 yine değişmez.
      const restored = await api.post("/api/admin/backups/restore", { name: reset.backup, company: second.id, confirm: second.code, password: ADMIN_PASSWORD });
      assert.equal(restored.status, 200, `geri yükleme: ${restored.status} ${JSON.stringify(restored.data).slice(0, 600)}`);
      assert.deepEqual(await numbers(api, second.id), before2, "002 sayıları (Cari Listesi, Hesap Mizanı, Ocak KDV Özeti, Mutabakat)");
      assert.deepEqual(counts(live2, OPENING_TABLES), openingsBefore, "002 açılış tabloları geri geldi");
      assert.equal(dataDigest(live1), digest1, "001 geri yüklemeden sonra da aynı");
      assert.deepEqual(Object.keys(dumpDiff(dump1, dumpOf(live1))), ["audit_events"], "001: geri yüklemeden sonra da yalnız işlem geçmişi (ortak katman izi)");
    });
  }

  for (const mode of ["movements", "all"]) {
    it(`${mode}: sıfırlamadan sonra Devri Geri Al — ön bilgi sıfırlamanın sildiği devir sonrası kayıtları 'silinen' sayar (durdurmaz), Geri Al devir öncesi hâli kurar; 001'e dokunmaz`, { timeout: 300_000 }, async () => {
      const { side, api, second, job } = await setup();
      const live1 = side.server.app.config.dbPath;
      const live2 = liveOf(side, second.id);
      const digest1 = dataDigest(live1);
      await must("002 sıfırla", api.post(`/api/companies/${second.id}/reset`, { mode, confirm: second.code, password: ADMIN_PASSWORD }));
      const info = await must("ön bilgi", onBilgi(api, second.id));
      console.log(`# KTB-O2 ${mode} ön bilgi: ${JSON.stringify({ nedenler: info.nedenler, sonrakiKayit: info.sonrakiKayit, yenidenBaslatma: info.yenidenBaslatma })}`);
      for (const neden of info.nedenler || []) assert.deepEqual(iletiDenetimi(neden), [], `ileti: ${JSON.stringify(neden)}`);
      assert.deepEqual(info.nedenler, [], "sıfırlanmış devirli dosyada Geri Al durmaz (d4c2 §A a3 ölçümü)");
      assert.equal(info.sonrakiKayit.eklenen, 0);
      assert.ok(info.sonrakiKayit.silinen >= 5, `devirden sonra (devirde taşınan K+1 / Ocak) kayıtlar silinmiş sayılır: ${JSON.stringify(info.sonrakiKayit)}`);
      const started = await startGeriAl(api, { company: second.id, code: second.code, kayitSayisi: info.sonrakiKayit.toplam });
      assert.equal(started.status, 200, `Geri Al: ${started.status} ${JSON.stringify(started.data).slice(0, 800)}`);
      const undo = await waitUndo(api, started.data.id);
      console.log(`# KTB-O2 ${mode} Geri Al iş: ${JSON.stringify({ state: undo.state, nedenler: undo.nedenler, uyarilar: undo.uyarilar }).slice(0, 2000)}`);
      for (const neden of [...(undo.nedenler || []), ...(undo.uyarilar || [])]) assert.deepEqual(iletiDenetimi(neden), [], `ileti: ${JSON.stringify(neden)}`);
      assert.equal(undo.state, "done");
      const after = await numbers(api, second.id);
      assert.deepEqual(after.mutabakat, [], "Geri Al'dan sonra 002 Mutabakat yeşil");
      assert.deepEqual(after.cari, [["Kapalı Müşteri", 3889], ["O2 Tedarikçisi", -4800]], "devir öncesi bakiyeler (1.000 − 1.000 + 333 − 44 + 1.200 + 2.400; alış 4.800)");
      assert.equal(readAll(live2, "SELECT COUNT(*) AS n FROM account_entries WHERE devir_run <> ''")[0].n, 0, "devir satırı kalmadı");
      assert.equal(dataDigest(live1), digest1, "001 değişmez");
      assert.ok(job.runId, "ön koşul: 002 devri");
    });
  }
});
