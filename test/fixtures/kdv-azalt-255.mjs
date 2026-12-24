// 2.5.5 S-MMI-1 = A: iptal artık belgenin ayını DEĞİŞTİRMEZ (azalış iptal ayının kendi satırıdır). Mahsuptan sonra belgenin ayında 391 / 191 AZALIŞINI (S4 taşıması, "Güncel Değil") sınayan testler
// azalışı Düzenle ile üretir: aynı belge KDV'siz (%0) kaydedilir — belgenin KDV'si kadar azalış; matrah, cari ve gün aynı kalır. S4 kuralının kendisi değişmedi.
/** api: { get, post } → { status, data }; adres: isteğin adresini tamamlar (şirket). Dönüş: Düzenle yanıtı. */
export async function kdvKaldir(api, id, adres = url => url) {
  const INV = "/api/workspace/invoices";
  const { data } = await api.get(adres(`${INV}/${id}`));
  const doc = data?.ok === true ? data.data : data; // ham istemci (e2e) zarflı döner
  const lines = doc.lines.map(line => ({ itemId: line.itemId, name: line.name, code: line.code, description: line.description, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: 0, withholdingCode: "", exemptionCode: "", expenseCode: line.expenseCode, originLineId: line.originLineId }));
  return api.post(adres(`${INV}/${id}/edit`), {
    kind: doc.kind, scenario: doc.scenario, accountId: doc.accountId, originalId: doc.originalId, issueDate: doc.issueDate, issueTime: doc.issueTime, number: doc.number, profile: doc.profile, vatPeriod: doc.vatPeriod,
    currency: doc.currency, rate: doc.rate, pricesIncludeVat: doc.pricesIncludeVat, stoppageRate: doc.stoppageRate, note: doc.note, lines, payment: { cash: [], cheques: [], endorse: [], rest: "open", dueDate: doc.dueDate }, force: true, cashForce: true, similarOk: true,
  });
}
