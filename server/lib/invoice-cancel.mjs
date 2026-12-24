// 2.5.5 S-MMI-1 = A — iptal edilen faturanın deftere etkisi: asıl madde yerinde kalır, iptal gününe (invoices.cancel_date, göç 69) ters kayıt yazılır. "Deftere giren belge" kümesi burada TEK yerde;
// Ana Defter, KDV dönem haritaları, KDV Özeti ile Stopaj ve Tevkifat Özeti aynı kümeyi okur.
// cancel_date '' = iptal değil, 2.5.4 ve öncesinin iptali ya da silinmiş belge → defterde yok. cancelled_at hiçbir defter kararında okunmaz. Sütun yoksa (göç görmemiş arşiv) 2.5.4'ün kümesi.
const columnsOf = store => new Set(store.all("PRAGMA table_info(invoices)").map(column => column.name));

/** WHERE parçası: kaydedilmiş belge ya da iptali deftere yazılmış belge. plus: süzgeçli okumada "+" (durum indeksi seçilmesin — routes/ledger.mjs X). */
export const ledgerInvoiceSql = (hasCancelDate, alias = "i", plus = "") =>
  hasCancelDate ? `(${plus}${alias}.status = 'issued' OR (${plus}${alias}.status = 'cancelled' AND ${alias}.cancel_date <> ''))` : `${plus}${alias}.status = 'issued'`;

/**
 * Defter maddesi kimliği → "KDV İndirim Dönemi" (yalnız maddenin ayından farklıysa): `invoice:<id>` alışın dönemi, `invoice-cancel:<id>` = iptal ayı ile dönemden GEÇ olan (dönemi iptal ayından
 * sonraysa asılla aynı ayda sıfırlanır; değilse iptal ayının indirimini azaltır). until: yalnız bu güne kadar tarihli belgeler (devir).
 */
export function vatPeriodMap(store, until = "") {
  const columns = columnsOf(store);
  const out = new Map();
  if (!columns.has("vat_period")) return out;
  const cancel = columns.has("cancel_date");
  for (const row of store.all(
    `SELECT id, vat_period AS period, substr(issue_date, 1, 7) AS month, ${cancel ? "substr(cancel_date, 1, 7)" : "''"} AS cancelMonth FROM invoices i
     WHERE kind = 'purchase' AND ${ledgerInvoiceSql(cancel)} AND vat_period <> '' AND vat_period <> substr(issue_date, 1, 7)${until ? " AND issue_date <= ?" : ""}`,
    ...(until ? [until] : []),
  )) {
    out.set(`invoice:${row.id}`, row.period);
    if (row.cancelMonth && row.period > row.cancelMonth) out.set(`invoice-cancel:${row.id}`, row.period);
  }
  return out;
}

/**
 * Raporların FROM alt sorgusu: kaydedilmiş belgeler + iptali deftere yazılmış belgeler (sign 1) + aynı iptaller ikinci kez (sign −1). Sütunlar: faturanınkiler + sign, day (madde günü),
 * vat_day (KDV günü: dönemi ayrı alışta dönem ayının ilk günü).
 */
export function ledgerInvoicesFrom(store) {
  const columns = columnsOf(store);
  const period = month => (columns.has("vat_period") ? `WHEN i.kind = 'purchase' AND i.vat_period <> '' AND ${month} THEN i.vat_period || '-01'` : "WHEN 0 THEN ''");
  const fields = "i.id, i.kind, i.number, i.party_json, i.rate, i.issue_date, i.try_net, i.try_vat, i.try_withheld, i.try_stoppage, i.stoppage_rate";
  // İptali deftere yazılmış belge yoksa (kısmi indeksle bir arama) ikinci kol hiç kurulmaz: tek kol dış sorguya açılır, okuma eskisi gibi.
  const cancel = columns.has("cancel_date") && Boolean(store.get("SELECT 1 AS found FROM invoices WHERE cancel_date <> '' LIMIT 1"));
  const main = `SELECT ${fields}, 1 AS sign, i.issue_date AS day, (CASE ${period("i.vat_period <> substr(i.issue_date, 1, 7)")} ELSE i.issue_date END) AS vat_day FROM invoices i WHERE ${ledgerInvoiceSql(cancel)}`;
  if (!cancel) return `(${main})`;
  return `(${main} UNION ALL SELECT ${fields}, -1, i.cancel_date, (CASE ${period("i.vat_period > substr(i.cancel_date, 1, 7)")} ELSE i.cancel_date END) FROM invoices i WHERE i.status = 'cancelled' AND i.cancel_date <> '')`;
}
