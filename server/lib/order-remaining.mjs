// 2.5.8 Siparişin kalanı (docs/devir/2.5.8-TEKLIF-PLANI.md kural 3). SAKLANMAZ: sipariş miktarı − yaşayan satış belgelerindeki miktar. Bağ fatura kalemindedir (invoice_lines.order_line_id);
// fatura iptal edilir, silinir ya da geri yüklenirse kalan kendiliğinden doğru olur. Yıl sonu devrinden sonra geçen yılın faturaları yeni dosyada yoktur: devredilmiş yılların arşivi de okunur
// (geçen yılın faturasına iadedeki yol, lib/devir/archive-invoices.mjs). Arşiv açılamazsa kalan BİLİNMEZ (unreadable: yıl); "hepsi kaldı" denmez.
// Sayılan: kaydedilmiş (issued) satış faturası ve serbest meslek makbuzu. İptal ve iade sayılmaz (iade siparişi yeniden açmaz, kural 5); taslak ayrı sayılır (draft), kalanı düşürmez (kural 3b).
// Toplu okunur: satır ya da sipariş başına sorgu yok.
import { archiveInvoiceToken, cutoffOf, withArchiveDb } from "./devir/archive-invoices.mjs";

const round3 = value => Math.round((Number(value) || 0) * 1000) / 1000;
const SALES = "('sale', 'smm')";
const hasLink = db => db.all("PRAGMA table_info(invoice_lines)").some(column => column.name === "order_line_id");

/** archives: devredilmiş yılların kayıtları (closedArchives) — istek anında. */
export function createOrderRemaining({ store, archives = () => [] }) {
  /** Yaşayan ve arşivdeki bağlı miktarlar: { unreadable, invoiced: Map(satır → miktar), draft: Map }. */
  function linked(lineIds, exceptInvoiceId = "") {
    const out = { unreadable: "", invoiced: new Map(), draft: new Map() };
    if (!lineIds.length) return out;
    const ids = JSON.stringify(lineIds);
    const add = (map, id, qty) => map.set(id, round3((map.get(id) || 0) + (Number(qty) || 0)));
    for (const row of store.all(
      `SELECT l.order_line_id AS id, i.status AS status, SUM(l.qty) AS qty FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id
       WHERE l.order_line_id IN (SELECT value FROM json_each(?)) AND l.order_line_id <> '' AND i.kind IN ${SALES} AND i.status IN ('issued', 'draft') AND i.id <> ? GROUP BY 1, 2`,
      ids, exceptInvoiceId,
    )) add(row.status === "issued" ? out.invoiced : out.draft, row.id, row.qty);
    for (const entry of archives()) {
      // Bağ sütunu olmayan arşiv (2.5.7 ve öncesinde devredilmiş yıl) sipariş taşımaz: 0.
      const rows = withArchiveDb(entry.file, db =>
        hasLink(db)
          ? db.all(
              `SELECT l.order_line_id AS id, SUM(l.qty) AS qty FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id
               WHERE l.order_line_id IN (SELECT value FROM json_each(?)) AND l.order_line_id <> '' AND i.kind IN ${SALES} AND i.status = 'issued' AND i.issue_date <= ? GROUP BY 1`,
              ids, cutoffOf(entry),
            )
          : []);
      if (!rows) return { ...out, unreadable: String(entry.year) };
      for (const row of rows) add(out.invoiced, row.id, row.qty);
    }
    return out;
  }

  /**
   * Sipariş satırlarının kalanı. exceptInvoiceId: düzenlenen faturanın kendisi (kendi miktarı sayılmaz). Eşzamanlıdır: fatura yazma işleminin içinden çağrılır.
   * Dönüş: { unreadable: "" | yıl, lines: Map(satır → { orderId, qty, invoiced, draft, remaining, over }) }. unreadable doluyken invoiced / remaining / over null'dır.
   */
  function orderRemaining(lineIds, { exceptInvoiceId = "" } = {}) {
    const wanted = [...new Set((lineIds || []).map(id => String(id || "")).filter(Boolean))];
    const rows = wanted.length
      ? store.all(
          `SELECT l.id, l.doc_id AS orderId, l.qty FROM trade_doc_lines l JOIN trade_docs d ON d.id = l.doc_id AND d.kind = 'order' AND d.deleted_at IS NULL
           WHERE l.id IN (SELECT value FROM json_each(?))`,
          JSON.stringify(wanted),
        )
      : [];
    const found = linked(rows.map(row => row.id), exceptInvoiceId);
    const lines = new Map();
    for (const row of rows) {
      const qty = round3(row.qty);
      const invoiced = found.unreadable ? null : found.invoiced.get(row.id) || 0;
      lines.set(row.id, {
        orderId: row.orderId,
        qty,
        invoiced,
        draft: found.draft.get(row.id) || 0,
        remaining: invoiced === null ? null : Math.max(0, round3(qty - invoiced)),
        over: invoiced === null ? null : Math.max(0, round3(invoiced - qty)),
      });
    }
    return { unreadable: found.unreadable, lines };
  }

  /** Ürün başına "Siparişte" (S-258-46): açık siparişlerin faturalanmamış miktarı. itemIds verilmezse bütün ürünler. Dönüş: { unreadable, items: Map(ürün → miktar) }; siparişsiz ürün haritada yok. */
  function orderedQty(itemIds = null) {
    const rows = store.all(
      `SELECT l.id, l.item_id AS itemId FROM trade_docs d JOIN trade_doc_lines l ON l.doc_id = d.id
       WHERE d.kind = 'order' AND d.status = 'open' AND d.deleted_at IS NULL AND l.item_id <> ''${itemIds ? " AND l.item_id IN (SELECT value FROM json_each(?))" : ""}`,
      ...(itemIds ? [JSON.stringify([...itemIds])] : []),
    );
    const { unreadable, lines } = orderRemaining(rows.map(row => row.id));
    const items = new Map();
    for (const row of rows) {
      const left = lines.get(row.id)?.remaining;
      if (unreadable) items.set(row.itemId, null);
      else if (left > 0) items.set(row.itemId, round3((items.get(row.itemId) || 0) + left));
    }
    return { unreadable, items };
  }

  /** Siparişin faturaları (kalem bağıyla): bu dosyadakiler (taslak ve iptal dahil) + arşivdekiler. Arşiv açılamazsa o yıl unreadable'da, okunanlar döner. */
  function linkedInvoices(lineIds) {
    const ids = JSON.stringify(lineIds);
    if (!lineIds.length) return { unreadable: "", invoices: [] };
    const sql = `SELECT i.id, i.number, i.issue_date AS issueDate, i.status, i.e_status AS eStatus, i.payable_total AS payable, i.currency, COUNT(*) AS qtyLines
      FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id WHERE l.order_line_id IN (SELECT value FROM json_each(?)) AND l.order_line_id <> ''`;
    const invoices = store.all(`${sql} GROUP BY i.id`, ids).map(row => ({ ...row, archivedYear: "" }));
    for (const entry of archives()) {
      const rows = withArchiveDb(entry.file, db => (hasLink(db) ? db.all(`${sql} AND i.issue_date <= ? GROUP BY i.id`, ids, cutoffOf(entry)) : []));
      if (!rows) return { unreadable: String(entry.year), invoices };
      invoices.push(...rows.map(row => ({ ...row, id: archiveInvoiceToken(entry.year, row.id), archivedYear: String(entry.year) })));
    }
    return { unreadable: "", invoices: invoices.sort((a, b) => (a.issueDate === b.issueDate ? 0 : a.issueDate < b.issueDate ? -1 : 1)) };
  }
  return { orderRemaining, orderedQty, linkedInvoices };
}
