// 2.5.7 P5 — D9 (plan §4): Devir Raporu'nun Listeler bölümünde ve özet kutularında programın iç kimliği ("plan-…", "aentry-…", Veri Sürümü) görünmez; satır belge numarası ve
// günüyle okunur. Saklı eski raporun okunması: test/devir-dz1-253.test.mjs.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must, pdfText } from "./banka-210-ortak.mjs";

const W = "/api/workspace";
const K = "2026-12-31";

describe("2.5.7 — Devir Raporu'nda iç kimlik yok", () => {
  let ctx;
  let api;
  before(async () => {
    ctx = await boot({ now: { time: "2027-01-20T12:00:00+03:00", fixed: true } });
    api = ctx.api;
  });
  after(() => ctx?.server.close());

  it("D9: bağ satırları tablo adı, gün ve belge numarasıyla; ekran ve PDF", async () => {
    const cari = (await must("cari", api.post(`${W}/accounts`, { name: "Deneme Müşteri", type: "customer" }))).id;
    const satis = (tarih, tutar, odeme) => must("satış", api.post(`${W}/invoices`, { kind: "sale", accountId: cari, issueDate: tarih, lines: [{ name: "Hizmet", qty: 1, unitPrice: tutar, discountRate: 0, vatRate: 0 }], payment: { cash: [], cheques: [], endorse: [], ...odeme }, force: true }));
    const taksitli = await satis("2026-06-02", 1200, { rest: "installments", installments: { count: 3, firstDue: "2027-02-01", everyMonths: 1 } });
    const acik = await satis("2026-11-03", 800, { rest: "open", dueDate: "2027-01-05" });
    await must("ocak tahsilatı", api.post(`${W}/accounts/${cari}/entries`, { kind: "in", amount: "300", date: "2027-01-11", method: "cash", invoiceId: acik.id }));
    const basla = await must("ön izleme", api.post("/api/admin/devir/preview", { company: "sirket-001", cutoff: K }));
    let is;
    do {
      await new Promise(resolve => setTimeout(resolve, 50));
      is = await must("ön izleme", api.get(`/api/admin/devir/preview/${basla.id}`));
    } while (is.state === "running");
    const { rapor } = is.result;
    const no = id => ctx.store.get("SELECT number FROM invoices WHERE id = ?", id).number;
    const baglar = rapor.rows.filter(row => row[0] === "Listeler" && String(row[1]).startsWith("Bağı A")).map(row => `${row[1]}: ${row[2]}`).sort();
    assert.equal(baglar.length, 2, baglar.join(" | "));
    assert.equal(baglar[0], `Bağı Arşiv Başvurusuna Çevrilen Ödeme: Taksit Kartları (02.06.2026) → 2026 Arşivi ${no(taksitli.id)} (02.06.2026)`);
    assert.ok(baglar[1].startsWith("Bağı Açık Kaleme Yönelen Ödeme: Cari Hareketleri (11.01.2027) → Devir: ") && baglar[1].includes(no(acik.id)), baglar[1]);
    const KIMLIK = /(?:plan|aentry|entry|invoice|account|kalem|stock)-[0-9a-z:]{4,}/;
    assert.doesNotMatch(JSON.stringify([rapor.rows, rapor.summary]), KIMLIK);
    assert.ok(!rapor.summary.some(([ad]) => ad === "Veri Sürümü"), "Veri Sürümü kutusu yok");
    const pdf = await api.raw("GET", `/api/admin/devir/preview/${basla.id}/report.pdf`);
    assert.equal(pdf.status, 200);
    const metin = pdfText(pdf.buffer);
    assert.doesNotMatch(metin, KIMLIK);
    assert.ok(!metin.includes("Veri Sürümü"));
  });
});
