// 2.5.2 D4a TUR 6 — İş 3 (KDV Özeti detayı; BAŞ MİMAR KARARI 03.12.2026 09:04 UTC BM-D4A3-1 (3) — göçle saklama, arşivden okuma YOK; göç 63): K'den önce tarihli ama KDV İndirim Dönemi
// K'den SONRA olan alış faturasının KDV Özeti satırı (ay, belge türü, oran, belge adedi, matrah, KDV, tevkifat) ve özetteki İndirilecek KDV (191) devirli dosyada devirsizle AYNI.
// Kâhin: aynı senaryo DEVİRSİZ ayrı sunucuda (programın kendi sayıları; ders 5). Devirli dosya programın KENDİ takaslı devriyle (ölçüm şartı ATLANMAZ).
// Senaryo (girdilerden elle):
//   S-12 satış 05.12.2026 1.000 (%20); A-12 alış 20.12.2026 300 (%20 → KDV 60) KDV İndirim Dönemi 2027-01; A-13 alış 22.12.2026 iki satır 200 (%20) + 100 (%10) KDV İndirim
//   Dönemi 2027-02; Aralık 2026 mahsubu; S-01 satış 03.01.2027 700 (%20).
//   Devirsiz KDV Özeti Ocak: Alış %20 1 belge 300 / 60; Satış %20 1 belge 700 / 140 — Şubat: Alış %10 1 belge 100 / 10, %20 1 belge 200 / 40.
//   Tabanda (devirli): A-12 ve A-13 yeni yılda budanır → Ocak / Şubat'ta alış satırı YOK, özetteki İndirilecek KDV eksik (60 + 50).
// Veri programın API'sinden (ders 17); saat sahte (ders 13); iki TZ'de koşulur.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { applyDry, NOW } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";

const RANGES = [
  ["Ocak", "from=2027-01-01&to=2027-01-31"],
  ["Şubat", "from=2027-02-01&to=2027-02-28"],
  ["Yıl", "from=2027-01-01&to=2027-12-31"],
  ["ay ortası", "from=2027-01-10&to=2027-02-15"],
];
async function build(side) {
  const api = side.api;
  const clock = side.server.clock;
  clock.set("2026-12-01T10:00:00+03:00");
  await api.post("/api/workspace/bank/setup/dismiss", {});
  const c = (await must("müşteri", api.post("/api/workspace/accounts", { name: "KDV Müşterisi", type: "customer" }))).id;
  const s = (await must("tedarikçi", api.post("/api/workspace/accounts", { name: "KDV Tedarikçisi", type: "supplier" }))).id;
  const line = (unitPrice, vatRate = 20) => ({ name: "Hizmet", qty: 1, unitPrice, discountRate: 0, vatRate });
  const inv = (label, body) => must(label, api.post("/api/workspace/invoices", { payment: { cash: [], cheques: [], endorse: [], rest: "open" }, force: true, ...body }));
  clock.set("2026-12-05T10:00:00+03:00");
  await inv("S-12", { kind: "sale", accountId: c, issueDate: "2026-12-05", lines: [line(1000)] });
  clock.set("2026-12-20T10:00:00+03:00");
  await inv("A-12", { kind: "purchase", accountId: s, number: "A-12", issueDate: "2026-12-20", vatPeriod: "2027-01", lines: [line(300)] });
  clock.set("2026-12-22T10:00:00+03:00");
  await inv("A-13", { kind: "purchase", accountId: s, number: "A-13", issueDate: "2026-12-22", vatPeriod: "2027-02", lines: [line(200), line(100, 10)] });
  clock.set("2026-12-31T18:00:00+03:00");
  await must("Aralık mahsup", api.post("/api/workspace/tax/vat-offset", { month: "2026-12" }));
  clock.set("2027-01-03T10:00:00+03:00");
  await inv("S-01", { kind: "sale", accountId: c, issueDate: "2027-01-03", lines: [line(700)] });
  clock.set(NOW.time);
}
async function kdv(api) {
  const out = {};
  for (const [name, range] of RANGES) {
    const report = await must(`KDV Özeti ${name}`, api.get(`/api/workspace/report-center/kdv-ozeti?${range}`));
    out[name] = { rows: report.rows, footers: report.footers, summary: report.summary, notes: report.notes ?? null };
  }
  return out;
}

describe("D4a TUR 6 — İş 3 / KDV Özeti detayı: K'den önce tarihli, KDV dönemi K'den sonraki alış faturası devirli dosyada devirsizle AYNI satırda", () => {
  let devirsiz;
  let kaynak;
  let devirli;
  let dry;
  let done;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    await build(devirsiz);
    kaynak = await boot({ now: NOW });
    await build(kaynak);
    dry = await applyDry(kaynak.api, { option: "borc-alacak" });
    done = await takas(kaynak.api);
    if (done.job.state === "done") devirli = await restart(kaynak);
  });
  after(async () => {
    await devirsiz?.server.close();
    if (devirli) await devirli.server.close();
    else await kaynak?.server.close();
  });

  it("ön koşul (devirsiz, girdilerden elle): Ocak alış %20 1 belge 300 / 60; Şubat alış %10 100 / 10 ve %20 200 / 40", async () => {
    const a = await kdv(devirsiz.api);
    const alis = rows => rows.filter(row => row[1] === "Alış").map(row => row.slice(2, 6).join(" "));
    assert.deepEqual(alis(a.Ocak.rows), ["%20 1 300,00 TL 60,00 TL"]);
    assert.deepEqual(alis(a.Şubat.rows), ["%10 1 100,00 TL 10,00 TL", "%20 1 200,00 TL 40,00 TL"]);
  });

  it("kuru koşu ve takaslı devir biter ('done'; ölçüm şartı atlanmadan)", () => {
    assert.equal(dry.job?.state, "done", JSON.stringify(dry.job?.nedenler || dry.job?.error || {}).slice(0, 800));
    assert.equal(done.job.state, "done", JSON.stringify(done.job.error || done.job.nedenler || done.job.sonuc?.degismezler?.filter(row => !row.ok) || {}).slice(0, 1200));
    assert.ok(devirli);
  });

  it("yeni yıl dosyası: iki alış faturasının KDV satırları devir izli (A-12 bir oran, A-13 iki oran); devirsiz dosyada tablo boş", () => {
    const rows = devirli.app.store.all("SELECT invoice_no AS no, date, rate, net, vat, devir_run AS run FROM vat_invoice_openings ORDER BY invoice_no, rate");
    assert.deepEqual(rows.map(r => [r.no, r.date, r.rate, r.net, r.vat, Boolean(r.run)]), [["A-12", "2027-01-01", 20, 300, 60, true], ["A-13", "2027-02-01", 10, 100, 10, true], ["A-13", "2027-02-01", 20, 200, 40, true]]);
    assert.equal(devirsiz.app.store.get("SELECT COUNT(*) AS n FROM vat_invoice_openings").n, 0);
  });

  for (const [name] of RANGES) {
    it(`KDV Özeti (${name}): satırlar, TOPLAM satırları ve özet devirli = devirsiz`, async () => {
      const a = (await kdv(devirsiz.api))[name];
      const b = (await kdv(devirli.api))[name];
      assert.deepEqual(b.rows, a.rows, "satırlar");
      assert.deepEqual(b.footers, a.footers, "TOPLAM satırları");
      assert.deepEqual(b.summary, a.summary, "özet");
      assert.deepEqual(b.notes, a.notes, "notlar");
    });
  }

  it("yeni yıl Mutabakat Testi yeşil", async () => {
    const result = await must("Mutabakat", devirli.api.get("/api/workspace/ledger/integrity"));
    assert.deepEqual(result.checks.filter(check => !check.ok).map(check => check.code), []);
  });
});
