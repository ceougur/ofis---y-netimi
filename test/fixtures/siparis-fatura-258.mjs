// 2.5.8 Siparişten fatura testlerinin gövdeleri: fatura formunun (hof-invoices.js) gönderdiği alanlar. Beklenen sayılar testlerdedir.
export const satirBagla = id => line => ({ ...line, orderLineId: id });
/** Siparişten fatura: miktarlar sipariş satırlarının sırasıyla; 0 yazılan satır girmez. */
export const faturaGovdesi = (siparis, miktarlar, extra = {}) => ({
  kind: "sale", scenario: siparis.lines.some(line => line.itemId) ? "goods_sale" : "service_sale", profile: "KAGIT", accountId: siparis.accountId, issueDate: siparis.issueDate, status: "issued",
  currency: siparis.currency, rate: siparis.rate || 1, pricesIncludeVat: siparis.pricesIncludeVat, discountRate: siparis.discountRate, orderNo: siparis.number, orderDate: siparis.issueDate, note: siparis.note,
  lines: siparis.lines.map((line, index) => ({ orderLineId: line.id, itemId: line.itemId, code: line.code, name: line.name, description: line.description, unit: line.unit, qty: miktarlar[index], unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: line.vatRate })).filter(line => line.qty > 0),
  payment: { cash: [], cheques: [], endorse: [], rest: "open" },
  ...extra,
});
/** Faturayı Düzenle: kayıtlı belge olduğu gibi (form dolu açılır, dokunulmadan kaydedilir). */
export const duzenleGovdesi = doc => ({
  updatedAt: doc.updatedAt, kind: doc.kind, scenario: doc.scenario, profile: doc.profile, accountId: doc.accountId, issueDate: doc.issueDate, issueTime: doc.issueTime, currency: doc.currency, rate: doc.rate,
  pricesIncludeVat: doc.pricesIncludeVat, discountRate: doc.discountRate, orderNo: doc.orderNo, orderDate: doc.orderDate, note: doc.note,
  lines: doc.lines.map(line => ({ orderLineId: line.orderLineId, itemId: line.itemId, code: line.code, name: line.name, description: line.description, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: line.vatRate })),
  payment: { ...doc.payment, ...(doc.payment?.mode ? { rest: doc.payment.mode } : {}), dueDate: doc.dueDate },
});
