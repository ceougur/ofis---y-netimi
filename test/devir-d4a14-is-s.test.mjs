// 2.5.2 D4a TUR 14 — İş S (S-D4A11-3 = A, kullanıcı 04.12.2026: "devirli dosya devirsiz gibi gösterir"): Alacak Yaşlandırma'da devrin cari satırı kalemi (Borç Yaz) ASIL HAREKET
// GÜNÜYLE yaşlanır — devirsiz dosya faturasız hareketi hareket gününden yaşlandırır. Fatura kalemi faturanın vadesiyle (D4a tur 1 / D4c TUR 3 kuralı AYNEN).
// KÂHİN (ders 5): aynı veri, devir YAPILMADAN — programın kendi devirsiz Alacak Yaşlandırma'sı (satır + özet tam eşitlik) ve elle beklenen dilimler.
// DERS 59 — hangi yanlış kod bu testi geçerdi? Veri her yanlış yolu AYRI dilime düşürür (bugün 05.01.2027):
//   Borç Yaz 20.11.2026 (vade 01.03.2027) 700: hareket günü → 31–60 (doğru); devir günü 01.01.2027 → 1–30; vade → Vadesi Gelmemiş.
//   Borç Yaz 01.10.2026 (vadesiz) 300: hareket günü → 90+ (doğru); devir günü → 1–30.
//   Satış faturası 20.12.2026 (vade 15.02.2027) 400: vade → Vadesi Gelmemiş (doğru); belge / açıklama günü (kuralı fatura kalemine de uygulayan kod) → 1–30.
// Taban kodu (vadeden yaşlandıran) 700'ü Vadesi Gelmemiş'e koyar → kırmızı.
import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";

const servers = [];
after(async () => {
  for (const server of servers) await server.app.close().catch(() => {});
});
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };

async function kur(api) {
  await must("kasa", api.post("/api/workspace/cash/opening", { amount: "5000", date: "2026-01-01" }));
  const C = (await must("cari", api.post("/api/workspace/accounts", { name: "Vadeli Borç Carisi", type: "customer", registeredOn: "2026-03-01" }))).id;
  await must("borç vadeli", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "debt", amount: "700", date: "2026-11-20", dueDate: "2027-03-01", note: "Kasım vadeli" }));
  await must("borç vadesiz", api.post(`/api/workspace/accounts/${C}/entries`, { kind: "debt", amount: "300", date: "2026-10-01", note: "Ekim" }));
  await must("fatura", api.post("/api/workspace/invoices", { kind: "sale", accountId: C, issueDate: "2026-12-20", lines: [{ name: "Hizmet", qty: 1, unitPrice: 400, discountRate: 0, vatRate: 0 }], payment: { ...pay, dueDate: "2027-02-15" }, force: true, cashForce: true }));
  return C;
}
const yaslandirma = async api => {
  const report = await must("Alacak Yaşlandırma", api.get("/api/workspace/report-center/alacak-yaslandirma"));
  return { rows: report.rows, summary: report.summary };
};
const kirmizi = async api => ((await must("Mutabakat", api.get("/api/workspace/ledger/integrity"))).checks || []).filter(check => !check.ok).map(check => check.code);

describe("D4a TUR 14 İş S — devir kaleminin Alacak Yaşlandırma dilimi asıl hareket gününden (devirli = devirsiz)", () => {
  it("Borç Yaz kalemleri hareket gününden, fatura kalemi vadesinden; satırlar ve özet devirsizle aynı", async () => {
    const a = await boot({ now: NOW });
    servers.push(a.server);
    await kur(a.api);
    const devirsiz = await yaslandirma(a.api);
    let b = await boot({ now: NOW });
    servers.push(b.server);
    await kur(b.api);
    const { job } = await takas(b.api);
    assert.equal(job.state, "done");
    b = await restart(b, { now: NOW });
    servers.push(b.server);
    assert.deepEqual(await kirmizi(b.api), [], "yeni yıl Mutabakat");
    const devirli = await yaslandirma(b.api);
    // Elle beklenen (kâhinden bağımsız ikinci denetim): Vadesi Gelmemiş 400 (fatura), 31–60 700, 90+ 300.
    const sum = Object.fromEntries(devirsiz.summary);
    assert.equal(sum["Vadesi Gelmemiş"], "400,00 TL", JSON.stringify(devirsiz.summary));
    assert.equal(sum["31–60 gün"], "700,00 TL", JSON.stringify(devirsiz.summary));
    assert.equal(sum["90+ gün"], "300,00 TL", JSON.stringify(devirsiz.summary));
    assert.deepEqual(devirli.summary, devirsiz.summary, "özet devirli = devirsiz");
    assert.deepEqual(devirli.rows, devirsiz.rows, "satırlar devirli = devirsiz");
  });
});
