// 2.5.2 D4c TUR 3 (İş 2 — B5 + K1) test yardımcıları. Ders 59 verisi (her beklenen sayı olası yanlış yolların her birinde FARKLI):
//   Satış faturası 1.000 + 200 KDV = 1.200 (12.12.2026, asıl vade 20.01.2027 — bugün 05.01.2027: vadesi gelmemiş; K+1 günüyle yaşlansaydı GECİKMİŞ olurdu);
//   Ocak'ta faturaya BAĞLI 400 tahsilat → kalan 800 (bağ düşülmezse 1.200);
//   Alış faturası 600 + 120 KDV = 720 (10.12.2026, asıl vade 03.01.2027 — GECİKMİŞ; tedarikçi) → Açık Borç 720 (kalem sayılmazsa 0; iki kez sayılırsa 1.440);
//   Faturasız Kasım borcu 300 (aynı müşteri) + Ocak'ta BAĞSIZ 100 tahsilat → tek borç sırası en önce vadesi gelene (devirsizde nereye düşüyorsa devirlide de oraya);
//   Kasa: 1 Ocak'ta 250 giriş (K1 — 'Bugün' / 'Bu Ay' giriş devir açılışını saymaz; açılış sayılsaydı Bugün 50.000'i aşardı).
// K sonrası hareketler devirden ÖNCE girilir (devirli ile devirsiz AYNI girdi; devir onları yeni yıla taşır, bağı devir kalemine yöneltir).
import { at, must } from "./devir-d4b2-ortak.mjs";

export async function b5Verisi(api, company, { k1 = false } = {}) {
  const post = (label, url, body) => must(label, api.post(at(url, company), body));
  const ids = {};
  await post("kasa açılışı", "/api/workspace/cash/opening", { amount: "50000", date: "2026-01-01" });
  // K1: banka hesabının açılışı da devir açılışı olarak 1 Ocak'a yazılır (Bugün / Bu Ay girişine girmemeli).
  ids.bank = (await post("banka hesabı", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Ana TL Hesabı", kind: "demand", opening: { date: "2026-06-01", amount: "30000" } })).id;
  ids.m = (await post("müşteri", "/api/workspace/accounts", { name: "Açık Faturalı Müşteri", type: "customer" })).id;
  ids.t = (await post("tedarikçi", "/api/workspace/accounts", { name: "Açık Faturalı Tedarikçi", type: "supplier" })).id;
  ids.sale = (await post("satış faturası", "/api/workspace/invoices", { kind: "sale", accountId: ids.m, issueDate: "2026-12-12", lines: [{ name: "Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-20" }, force: true })).id;
  ids.purchase = (await post("alış faturası", "/api/workspace/invoices", { kind: "purchase", number: "TDR2026000000042", accountId: ids.t, issueDate: "2026-12-10", lines: [{ name: "Malzeme", qty: 1, unitPrice: 600, discountRate: 0, vatRate: 20 }], payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: "2027-01-03" }, force: true })).id;
  await post("faturasız borç", `/api/workspace/accounts/${ids.m}/entries`, { kind: "debt", amount: "300", date: "2026-11-01", note: "Faturasız Kasım borcu" });
  await post("Aralık mahsubu", "/api/workspace/tax/vat-offset", { month: "2026-12" });
  if (k1) {
    // K1 (devir 1 Ocak'ta — bugün = K+1): yalnız 1 Ocak'ın gerçek kasa girişi (250) Bugün'de sayılır.
    await post("1 Ocak kasa girişi", "/api/workspace/cash", { kind: "in", amount: "250", date: "2027-01-01", description: "Yılbaşı girişi" });
    return ids;
  }
  await post("Ocak bağlı tahsilat", `/api/workspace/accounts/${ids.m}/entries`, { kind: "in", amount: "400", date: "2027-01-03", note: "Faturaya bağlı", method: "cash", cashForce: true, invoiceId: ids.sale });
  await post("Ocak bağsız tahsilat", `/api/workspace/accounts/${ids.m}/entries`, { kind: "in", amount: "100", date: "2027-01-04", note: "Bağsız", method: "cash", cashForce: true });
  await post("1 Ocak kasa girişi", "/api/workspace/cash", { kind: "in", amount: "250", date: "2027-01-01", description: "Yılbaşı girişi" });
  return ids;
}
const money = value => Math.round(Number(value) * 100);
/** Üç ekranın sayıları (karşılaştırılabilir; kimliksiz). */
export async function b5Ekranlar(api, company) {
  const report = await must("açık faturalar", api.get(at("/api/workspace/report-center/acik-faturalar", company)));
  const overview = await must("genel bakış", api.get(at("/api/workspace/overview", company)));
  const summary = await must("şirketler özeti", api.get(`/api/companies/report?ids=${encodeURIComponent(company)}`));
  const row = (summary.rows || []).find(item => item.id === company) || {};
  return {
    acikFaturalar: { satirlar: (report.rows || []).map(cells => cells.join(" | ")), ozet: report.summary },
    genelBakis: { openSale: money(overview.invoices?.openSale), overdueSale: money(overview.invoices?.overdueSale), openPurchase: money(overview.invoices?.openPurchase), overduePurchase: money(overview.invoices?.overduePurchase), receivable: money(overview.receivable?.total), payable: money(overview.payable?.total) },
    sirketlerOzeti: { invoiceOpenSale: money(row.invoiceOpenSale), invoiceOpenPurchase: money(row.invoiceOpenPurchase), receivable: money(row.receivable), payable: money(row.payable) },
    kasa: overview.cash ? { today: overview.cash.today ?? null, month: overview.cash.month ?? null } : null,
  };
}
