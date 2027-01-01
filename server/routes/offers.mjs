// 2.5.8 Teklif ve Sipariş (docs/devir/2.5.8-TEKLIF-PLANI.md; uç sözleşmesi docs/devir/2.5.8-DEVAM/teklif-sunucu/SOZLESME.md).
//
// Teklif → (Kabul Et) → sipariş → (Faturaya Dönüştür) → fatura. Teklif ve sipariş para, stok, defter ve KDV kaydı YAZMAZ; Dönem Kilidi'ne girmez. Tek para dışı istisna kabulde açılan cari
// satırıdır. Kalan saklanmaz (lib/order-remaining.mjs); süresi dolma okurken hesaplanır. Hiçbir GET veri tabanına yazmaz.
// Düzenle'de satır kimliği DURUR (fatura kalemi siparişin satırını gösterir); sil-yaz yok.
import { randomUUID } from "node:crypto";
import { HttpError, ok, parseJson, readJson, sendBuffer, text } from "../lib/http.mjs";
import { bodyHash, createIdempotency } from "../lib/idempotency.mjs";
import { CURRENCIES, VAT_RATES, amountInWords } from "../lib/invoice-math.mjs";
import { foldPersonName } from "../lib/names.mjs";
import { ACCOUNT_TYPES } from "../lib/accounts.mjs";
import { KIND_LABEL, PREFIX, addDays, computeLines, dayText, headInput, invalid, linesInput, onDay, partyFromAccount, partyInput, phoneKeys, qtyInput, totalsOf } from "../lib/offer-input.mjs";
import { offerListPdf, offerListXlsx, offerPdf, offerXlsx, sellerHead } from "../lib/offer-output.mjs";
import { createOrderRemaining } from "../lib/order-remaining.mjs";
import { closedArchives } from "../lib/devir/archive-invoices.mjs";
import { isIsoDate } from "../lib/period.mjs";
import { canUser } from "../lib/permissions.mjs";
import { createReportHeader } from "../lib/report-header.mjs";
import { assertRowVersion } from "../lib/row-version.mjs";
import { ANONYMOUS_TCKN } from "../lib/tax-id.mjs";
import { UNITS, unitLabel } from "../lib/units.mjs";
import { systemClock } from "../lib/clock.mjs";

const BASE = "/api/workspace/offers";
// Fatura ayarlarının önekiyle: Şirket Verisini Sıfırla'da fatura ayarları gibi kalır (server/app.mjs KEEP_SETTINGS).
const VALID_DAYS_KEY = "invoice.offerValidDays";
const VALID_DAYS = 15;
export const STATES = Object.freeze({
  offer: Object.freeze({ waiting: "Bekliyor", expired: "Süresi Doldu", accepted: "Kabul Edildi", orphan: "Kabul Edildi, Siparişi Yok", rejected: "Reddedildi" }),
  order: Object.freeze({ open: "Açık", partial: "Kısmen Faturalandı", done: "Tamamlandı", closed: "Kapatıldı", cancelled: "İptal Edildi", unknown: "Kalan Hesaplanamıyor" }),
});
const INVOICE_STATUS = Object.freeze({ draft: "Taslak", issued: "Kaydedildi", cancelled: "İptal Edildi" });
const SORTS = new Set(["date", "number", "party", "amount", "valid"]);
const DOC_SQL = `SELECT d.id, d.kind, d.year, d.seq, d.number, d.issue_date AS issueDate, d.valid_until AS validUntil, d.delivery_date AS deliveryDate, d.status, d.account_id AS accountId, d.party_json AS partyJson,
    d.currency, d.rate, d.vat_included AS vatIncluded, d.discount_rate AS discountRate, d.net_total AS netTotal, d.vat_total AS vatTotal, d.payable_total AS payableTotal,
    d.payment_terms AS paymentTerms, d.delivery_terms AS deliveryTerms, d.note, d.source_id AS sourceId, d.closed_at AS closedAt, d.closed_by AS closedBy,
    d.created_by AS createdBy, d.created_at AS createdAt, d.updated_at AS updatedAt, d.deleted_at AS deletedAt FROM trade_docs d`;
const LINE_SQL = `SELECT l.id, l.doc_id AS docId, l.seq, l.item_id AS itemId, l.code, l.name, l.description, l.unit, l.qty, l.unit_price AS unitPrice, l.discount_rate AS discountRate, l.vat_rate AS vatRate,
    l.base, l.discount, l.net, l.vat, l.gross, l.source_line_id AS sourceLineId FROM trade_doc_lines l`;
const qtyText = value => new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 3 }).format(Number(value) || 0);
const listText = numbers => (numbers.length > 3 ? `${numbers.slice(0, 3).join(", ")} ve ${numbers.length - 3} belge daha` : numbers.join(", "));

export function registerOfferRoutes(router, { auth, store, audit, events, access, companies = null, companyId = "", period, accounts, invoices, now: clock = systemClock }) {
  const now = () => clock().toISOString();
  const today = () => (typeof clock.today === "function" ? clock.today() : now().slice(0, 10));
  const newId = prefix => `${prefix}-${randomUUID()}`;
  const requests = createIdempotency({ store, now: clock });
  const reportHeader = createReportHeader({ store });
  const { orderRemaining, orderedQty, linkedInvoices } = createOrderRemaining({ store, archives: () => closedArchives(companies, companyId, period?.devirBase?.() || "") });
  const viewer = req => auth.requirePermission(req, "offers.view");
  const editor = req => {
    const user = auth.requirePermission(req, "offers.manage");
    auth.requirePermission(req, "offers.view");
    return user;
  };
  // Canlı olay yalnız teklifleri görebilene; Anlık Durum bu türü dinlemez (para yok).
  const changed = (user, id) => {
    if (!events) return;
    const users = store.all("SELECT id, role, role_key, grants_json FROM users WHERE active = 1 AND deleted_at IS NULL").filter(member => access?.can(member, "offers.view")).map(member => member.id);
    events.publish("workspace.changed", { kind: "offers", offerId: id, actorId: user.id, actorName: user.display_name }, { except: user.id, users });
  };

  // ---------- Okuma ----------
  const validDays = () => {
    const value = Number(store.setting(VALID_DAYS_KEY, String(VALID_DAYS)));
    return Number.isInteger(value) && value >= 0 && value <= 365 ? value : VALID_DAYS;
  };
  const defaults = () => {
    const own = invoices()?.settings?.()?.defaults || {};
    return { validDays: validDays(), vatRate: Number(own.vatRate ?? 20), pricesIncludeVat: own.pricesIncludeVat === true };
  };
  const missing = () => new HttpError(404, "Teklif ya da sipariş bulunamadı; silinmiş olabilir. Listeyi yenileyin.", { code: "offer-missing" });
  const find = (id, kind = "") => {
    const row = store.get(`${DOC_SQL} WHERE d.id = ? AND d.deleted_at IS NULL`, text(id).slice(0, 120));
    if (!row || (kind && row.kind !== kind)) throw missing();
    return row;
  };
  const linesOf = id => store.all(`${LINE_SQL} WHERE l.doc_id = ? ORDER BY l.seq, l.rowid`, id);
  const orderOf = offerId => store.get(`${DOC_SQL} WHERE d.source_id = ? AND d.kind = 'order' AND d.deleted_at IS NULL`, offerId) || null;
  const personName = id => (id ? store.get("SELECT display_name AS name FROM users WHERE id = ?", id)?.name || "" : "");
  const offerState = (row, hasOrder, day) => {
    if (row.status === "rejected") return "rejected";
    if (row.status === "accepted") return hasOrder ? "accepted" : "orphan";
    return row.validUntil && row.validUntil < day ? "expired" : "waiting";
  };
  // lines: siparişin satırlarının kalan bilgisi (orderRemaining değerleri).
  const orderState = (row, lines, unreadable) => {
    if (row.status === "closed") return unreadable || lines.some(line => line.invoiced > 0) ? "closed" : "cancelled";
    if (unreadable) return "unknown";
    if (lines.length && lines.every(line => line.remaining <= 0)) return "done";
    return lines.some(line => line.invoiced > 0) ? "partial" : "open";
  };
  // S-258-72: düğmenin adı durum adının kuralından gelir; kapatılınca "İptal Edildi" olacak siparişte "Siparişi İptal Et".
  const CLOSE_LABEL = { cancelled: "Siparişi İptal Et", closed: "Kalanı Kapat" };
  const closeLabelOf = (lines, unreadable = "") => CLOSE_LABEL[orderState({ status: "closed" }, lines, unreadable)];
  /** Siparişleri kapatmanın yolu, düğmenin o siparişlerde yazan adıyla. lines: satır → kalan bilgisi (orderRemaining().lines); rows: { id, docId }. */
  function closeHint(rows, left) {
    const byDoc = new Map();
    for (const row of rows) byDoc.set(row.docId, [...(byDoc.get(row.docId) || []), left.lines.get(row.id)]);
    const labels = new Set([...byDoc.values()].map(lines => closeLabelOf(lines, left.unreadable)));
    if (labels.size > 1) return `${CLOSE_LABEL.cancelled}'e (bir kısmı faturalanan siparişte ${CLOSE_LABEL.closed}'a) basın`;
    return labels.has(CLOSE_LABEL.cancelled) ? `${CLOSE_LABEL.cancelled}'e basın` : `${CLOSE_LABEL.closed}'a basın`;
  }
  const archiveText = year =>
    `Kalan miktar hesaplanamıyor: ${year} arşivi açılamadı (dosya bulunamadı ya da bozuk); o yıl kesilen faturalar sayılamıyor. Yönetici Yönetim › Yedekler › Devir Yedekleri'nden ${year} arşivini geri yüklemeli.`;
  const unknownRemaining = year => new HttpError(409, `${archiveText(year)} Hiçbir kayıt değişmedi.`, { code: "order-remaining-unknown", year });

  function detail(id, user) {
    const row = find(id);
    const day = today();
    const manage = canUser(user, "offers.manage");
    const party = parseJson(row.partyJson, {});
    const accountAlive = !row.accountId || accounts().exists(row.accountId);
    const items = new Map(store.all("SELECT id, sale_price AS price, vat_rate AS vat, deleted_at AS deletedAt FROM stock_items WHERE id IN (SELECT item_id FROM trade_doc_lines WHERE doc_id = ?)", row.id).map(item => [item.id, item]));
    // cardPrice, cardVat: ürünün bugünkü satış fiyatı ve KDV oranı — formda ürün değişince kendiliğinden gelmiş olan yeni ürününkiyle değişir, elle yazılan kalır (S-258-67, 83).
    let lines = linesOf(row.id).map(({ docId, ...line }) => ({ ...line, itemDeleted: Boolean(items.get(line.itemId)?.deletedAt), ...(items.has(line.itemId) ? { cardPrice: Number(items.get(line.itemId).price) || 0, cardVat: items.get(line.itemId).vat } : {}) }));
    const totals = totalsOf(lines, Boolean(row.vatIncluded));
    const isOrder = row.kind === "order";
    const blocks = { edit: "", delete: "", accept: "", invoice: "" };
    let state;
    let remainingError = "";
    let closeLabel = "";
    let linked = { invoices: [] };
    let source = null;
    let order = null;
    const notices = [];
    if (isOrder) {
      const left = orderRemaining(lines.map(line => line.id));
      const values = [...left.lines.values()];
      state = orderState(row, values, left.unreadable);
      closeLabel = closeLabelOf(values, left.unreadable);
      remainingError = left.unreadable ? archiveText(left.unreadable) : "";
      lines = lines.map(line => {
        const { invoiced, draft, remaining, over } = left.lines.get(line.id);
        return { ...line, invoiced, draft, remaining, over };
      });
      linked = linkedInvoices(lines.map(line => line.id));
      for (const invoice of linked.invoices) if (invoice.status === "issued" && invoice.eStatus === "rejected") notices.push(`${invoice.number} reddedilmiş e-Fatura; İptal Et yapılana kadar siparişten sayılır.`);
      for (const line of lines) if (line.over > 0) notices.push(`“${line.name}”: siparişten ${qtyText(line.over)} ${line.unit} fazla faturalandı.`);
      const from = row.sourceId ? store.get("SELECT id, number, issue_date AS issueDate, deleted_at AS deletedAt FROM trade_docs WHERE id = ?", row.sourceId) : null;
      if (from) source = { id: from.id, number: from.number, issueDate: from.issueDate, deleted: Boolean(from.deletedAt) };
      if (row.status === "closed") blocks.edit = blocks.invoice = closedText(row);
      else if (left.unreadable) blocks.edit = blocks.invoice = remainingError;
      else if (!accountAlive) blocks.invoice = `“${party.name}” carisi silinmiş. Önce Silinenler'den cariyi geri yükleyin.`;
      else if (state === "done") blocks.invoice = "Siparişin tamamı faturalandı.";
      blocks.delete = left.unreadable ? remainingError : deleteText(row, linked.invoices);
    } else {
      const born = orderOf(row.id);
      if (born) {
        const left = orderRemaining(linesOf(born.id).map(line => line.id));
        const bornState = orderState(born, [...left.lines.values()], left.unreadable);
        // Elle yazılan teklifin carisi kabulde siparişe yazılır: teklif kartı onu gösterir.
        order = { id: born.id, number: born.number, state: bornState, stateLabel: STATES.order[bornState], accountId: born.accountId, accountName: parseJson(born.partyJson, {}).name || "", accountDeleted: !accounts().exists(born.accountId) };
        blocks.edit = blocks.delete = blocks.accept = acceptedText(row, born);
      } else if (row.status === "rejected") blocks.edit = blocks.accept = rejectedText(row);
      state = offerState(row, Boolean(born), day);
    }
    const offerOpen = !isOrder && ["waiting", "expired", "orphan"].includes(state);
    return {
      id: row.id,
      kind: row.kind,
      kindLabel: KIND_LABEL[row.kind],
      number: row.number,
      issueDate: row.issueDate,
      validUntil: row.validUntil,
      deliveryDate: row.deliveryDate,
      deliveryTerms: row.deliveryTerms,
      paymentTerms: row.paymentTerms,
      note: row.note,
      status: row.status,
      state,
      stateLabel: STATES[row.kind][state],
      accountId: row.accountId,
      accountDeleted: !accountAlive,
      party,
      currency: row.currency,
      rate: row.rate,
      pricesIncludeVat: Boolean(row.vatIncluded),
      discountRate: row.discountRate,
      lines,
      totals,
      amountInWords: amountInWords(totals.payable, row.currency),
      source,
      order,
      invoices: linked.invoices.map(invoice => ({ ...invoice, statusLabel: INVOICE_STATUS[invoice.status] || invoice.status })),
      remainingError,
      closeLabel,
      notices,
      closedAt: row.closedAt,
      closedBy: personName(row.closedBy),
      actorName: personName(row.createdBy),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      can: {
        edit: manage && !blocks.edit,
        delete: manage && !blocks.delete,
        accept: manage && offerOpen,
        reject: manage && offerOpen,
        reopen: manage && state === "rejected",
        close: manage && ["open", "partial"].includes(state),
        open: manage && isOrder && row.status === "closed",
        invoice: isOrder && !blocks.invoice && canUser(user, "invoices.manage"),
      },
      blocks,
    };
  }

  // ---------- Neden cümleleri ----------
  const acceptedText = (row, order) => `${row.number} kabul edildi, ${order.number} siparişi açıldı; teklif değiştirilemez ve silinemez. Değişiklik siparişte yapılır; teklifi yeniden açmak için önce siparişi silin.`;
  const rejectedText = row => `${row.number} reddedildi olarak işaretli. Önce Reddi Geri Al'a basın.`;
  const closedText = row => `${row.number} kapatılmış. Önce Yeniden Aç'a basın.`;
  const deleteText = (row, linked) => {
    const live = linked.filter(invoice => invoice.status !== "cancelled");
    if (!live.length) return "";
    const issued = live.filter(invoice => invoice.status === "issued").map(invoice => invoice.number || "numarasız fatura");
    return issued.length
      ? `${row.number} siparişinin faturası var (${listText(issued)}); faturası olan sipariş silinmez. Kalanı gitmeyecekse Kalanı Kapat'a basın; sipariş yanlışsa önce faturayı iptal edin.`
      : `${row.number} siparişinin taslak faturası var; sipariş silinmez. Önce Faturalar › Taslaklar'dan taslağı silin.`;
  };
  const staleAt = (body, row) => assertRowVersion(body, row, { message: `${row.number} siz bakarken değişti; değişiklikleriniz kaydedilmedi. Belgeyi yeniden açıp tekrar deneyin.`, code: "offer-stale" });
  const acceptedError = (row, order, message = acceptedText(row, order)) => new HttpError(409, message, { code: "offer-accepted", orderId: order.id, orderNumber: order.number });
  /** Teklifin yazılabilir olması: siparişi yok, reddedilmemiş. */
  function assertOfferOpen(row) {
    const order = orderOf(row.id);
    if (order) throw acceptedError(row, order);
    if (row.status === "rejected") throw new HttpError(409, rejectedText(row), { code: "offer-rejected" });
  }

  // ---------- Yazma ----------
  const itemsOf = lines => {
    const ids = (Array.isArray(lines) ? lines : []).map(line => text(line?.itemId)).filter(Boolean);
    return new Map(ids.length ? store.all("SELECT id, code, name, unit, deleted_at AS deletedAt FROM stock_items WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(ids)).map(row => [row.id, row]) : []);
  };
  function docInput(body, kind, existing = null) {
    const base = defaults();
    const lines = existing ? linesOf(existing.id) : [];
    const head = headInput(body, { kind, existing: existing ? { ...existing, pricesIncludeVat: Boolean(existing.vatIncluded) } : null, today: today(), validDays: base.validDays, pricesIncludeVat: base.pricesIncludeVat });
    const previous = existing ? parseJson(existing.partyJson, {}) : null;
    const accountId = body.accountId === undefined && existing ? existing.accountId : text(body.accountId);
    let party;
    if (kind === "offer" && body.accountId === undefined && accountId && !accounts().exists(accountId)) {
      // Carisi silinmiş teklif: alıcı ve bağ olduğu gibi kalır (cari geri yüklenirse teklif yine onundur); yalnız Yetkili değişebilir.
      party = body.party?.contact === undefined ? previous : { ...previous, contact: partyInput({ name: "-", contact: body.party.contact }).contact };
    } else if (accountId) {
      if (!accounts().exists(accountId))
        throw kind === "order" ? accountRequired("Seçilen cari bulunamadı; silinmiş olabilir. Silinenler'den geri yükleyin ya da başka cari seçin.") : invalid("Seçilen cari bulunamadı; silinmiş olabilir. Başka cari seçin ya da alıcıyı elle yazın.", "accountId");
      const own = existing?.accountId === accountId;
      const contact = body.party?.contact === undefined ? (own ? previous.contact || "" : "") : partyInput({ name: "-", contact: body.party.contact }).contact;
      party = partyFromAccount(accounts().accountRow(accountId), contact);
    } else {
      if (kind === "order") throw accountRequired("Siparişin carisini seçin. Sipariş yalnız var olan cariye yazılır; yeni müşteriyi önce Cariler'den “+ Yeni Cari” ile açın ya da ona teklif verin.");
      party = partyInput(body.party === undefined && previous ? previous : body.party);
    }
    const input = body.lines === undefined && existing ? lines : body.lines;
    const computed = computeLines(linesInput(input, { itemsById: itemsOf(input), existing: new Map(lines.map(line => [line.id, line])), defaultVat: base.vatRate }), head);
    return { kind, ...head, accountId, party, lines: computed, totals: totalsOf(computed, head.pricesIncludeVat) };
  }
  const accountRequired = message => new HttpError(400, message, { code: "order-account-required", field: "accountId" });
  // Sürüm her yazımda ilerler: aynı milisaniyede (ya da saat geri alınmışsa) önceki sürümden büyük damga.
  const stampAfter = previous => {
    const at = now();
    return !previous || at > previous ? at : new Date(Date.parse(previous) + 1).toISOString();
  };
  const HEAD = [
    ["issue_date", doc => doc.issueDate], ["valid_until", doc => doc.validUntil], ["delivery_date", doc => doc.deliveryDate], ["account_id", doc => doc.accountId], ["party_json", doc => JSON.stringify(doc.party)],
    ["currency", doc => doc.currency], ["rate", doc => doc.rate], ["vat_included", doc => (doc.pricesIncludeVat ? 1 : 0)], ["discount_rate", doc => doc.discountRate], ["net_total", doc => doc.totals.net], ["vat_total", doc => doc.totals.vat],
    ["payable_total", doc => doc.totals.payable], ["payment_terms", doc => doc.paymentTerms], ["delivery_terms", doc => doc.deliveryTerms], ["note", doc => doc.note],
  ];
  const LINE = [
    ["item_id", "itemId"], ["code", "code"], ["name", "name"], ["description", "description"], ["unit", "unit"], ["qty", "qty"], ["unit_price", "unitPrice"], ["discount_rate", "discountRate"], ["vat_rate", "vatRate"],
    ["base", "base"], ["discount", "discount"], ["net", "net"], ["vat", "vat"], ["gross", "gross"], ["source_line_id", "sourceLineId"],
  ];
  function insertDoc(user, doc, { sourceId = "" } = {}) {
    const id = newId(doc.kind);
    const year = Number(doc.issueDate.slice(0, 4));
    // Silinen belge de sayılır (silme yumuşak): verilen numara yeniden verilmez.
    const seq = (store.get("SELECT MAX(seq) AS n FROM trade_docs WHERE kind = ? AND year = ?", doc.kind, year)?.n || 0) + 1;
    const number = `${PREFIX[doc.kind]}${year}${String(seq).padStart(6, "0")}`;
    const at = now();
    store.run(
      `INSERT INTO trade_docs (id, kind, year, seq, number, source_id, created_by, created_at, updated_at, ${HEAD.map(([column]) => column).join(", ")}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ${HEAD.map(() => "?").join(", ")})`,
      id, doc.kind, year, seq, number, sourceId, user.id, at, at, ...HEAD.map(([, read]) => read(doc)),
    );
    doc.lines.forEach((line, index) => insertLine(id, line, index));
    return { id, number };
  }
  const insertLine = (docId, line, index) =>
    store.run(`INSERT INTO trade_doc_lines (id, doc_id, seq, ${LINE.map(([column]) => column).join(", ")}) VALUES (?, ?, ?, ${LINE.map(() => "?").join(", ")})`, newId("tline"), docId, index + 1, ...LINE.map(([, key]) => line[key]));
  /** Formdaki belge kayıtlıdan farklı mı (yazılacak her alan ve satır). */
  function differs(row, doc) {
    const party = parseJson(row.partyJson, {});
    const old = { ...row, party: Object.fromEntries(Object.keys(doc.party).map(key => [key, party[key] ?? ""])), pricesIncludeVat: Boolean(row.vatIncluded), totals: { net: row.netTotal, vat: row.vatTotal, payable: row.payableTotal } };
    const print = (head, lines) => JSON.stringify([HEAD.map(([, read]) => read(head)), lines.map(line => [line.id, ...LINE.map(([, key]) => line[key])])]);
    return print(old, linesOf(row.id)) !== print(doc, doc.lines);
  }
  /** Düzenle: satır kimliği durur; formdan çıkarılan satır silinir. */
  function updateDoc(user, row, doc) {
    const kept = new Set(doc.lines.map(line => line.id).filter(Boolean));
    store.run(`UPDATE trade_docs SET ${HEAD.map(([column]) => `${column} = ?`).join(", ")}, updated_by = ?, updated_at = ? WHERE id = ?`, ...HEAD.map(([, read]) => read(doc)), user.id, stampAfter(row.updatedAt), row.id);
    for (const line of linesOf(row.id)) if (!kept.has(line.id)) store.run("DELETE FROM trade_doc_lines WHERE id = ?", line.id);
    doc.lines.forEach((line, index) => {
      if (line.id) store.run(`UPDATE trade_doc_lines SET seq = ?, ${LINE.map(([column]) => `${column} = ?`).join(", ")} WHERE id = ?`, index + 1, ...LINE.map(([, key]) => line[key]), line.id);
      else insertLine(row.id, line, index);
    });
  }
  const setStatus = (user, row, status, extra = {}) => {
    const columns = Object.entries({ status, ...extra });
    store.run(`UPDATE trade_docs SET ${columns.map(([column]) => `${column} = ?`).join(", ")}, updated_by = ?, updated_at = ? WHERE id = ?`, ...columns.map(([, value]) => value), user.id, stampAfter(row.updatedAt), row.id);
  };
  const docInfo = doc => ({ number: doc.number, name: doc.party?.name ?? parseJson(doc.partyJson, {}).name ?? "", payable: doc.totals?.payable ?? doc.payableTotal, currency: doc.currency, issueDate: doc.issueDate });

  /** Faturalanmış (ya da taslakta duran) siparişin düzenlenmesinin sınırları (kural 15). */
  function assertOrderEdit(row, doc) {
    if (row.status === "closed") throw new HttpError(409, closedText(row), { code: "order-closed" });
    const before = linesOf(row.id);
    const left = orderRemaining(before.map(line => line.id));
    if (left.unreadable) throw unknownRemaining(left.unreadable);
    const used = before.filter(line => left.lines.get(line.id).invoiced > 0 || left.lines.get(line.id).draft > 0);
    if (!used.length) return;
    const numbers = linkedInvoices(used.map(line => line.id)).invoices.filter(invoice => invoice.status !== "cancelled").map(invoice => invoice.number || "taslak fatura");
    const refuse = (message, extra = {}) => new HttpError(409, message, { code: "order-invoiced", invoices: numbers, ...extra });
    const what = `${row.number} siparişinin faturası var (${listText(numbers)})`;
    if (doc.accountId !== row.accountId) throw refuse(`${what}; carisi değiştirilemez. Bu cari için yeni sipariş açın.`, { field: "accountId" });
    if (doc.currency !== row.currency) throw refuse(`${what}; para birimi değiştirilemez.`, { field: "currency" });
    for (const line of used) {
      const { invoiced, draft } = left.lines.get(line.id);
      const at = doc.lines.findIndex(item => item.id === line.id);
      const state = invoiced > 0 ? `${qtyText(invoiced)} ${line.unit} faturalandı` : `${qtyText(draft)} ${line.unit} taslak faturada`;
      if (at < 0) throw refuse(`“${line.name}”: ${state}; satır siparişten çıkarılamaz (${listText(numbers)}).`);
      if (unitLabel(doc.lines[at].unit) !== unitLabel(line.unit)) throw refuse(`“${line.name}”: ${state}; satırın birimi değiştirilemez. Yeni birimi ayrı satır olarak ekleyin.`, { line: at });
      if (doc.lines[at].itemId !== line.itemId) throw refuse(`“${line.name}”: ${state}; satırın ürünü değiştirilemez. Yeni ürünü ayrı satır olarak ekleyin.`, { line: at });
      // Yalnız miktarı AZALTILAN satır: onayla fazla faturalanmış satır, siparişin notu ya da başka satırı düzeltilirken engel olmaz (N6).
      if (doc.lines[at].qty < line.qty && doc.lines[at].qty < invoiced) throw refuse(`“${line.name}”: ${state}; sipariş miktarı bundan az olamaz.`, { line: at });
    }
  }

  // ---------- Kabul Et ----------
  /** Alıcıyla aynı olabilecek cariler: vergi no → telefon → ad (kural: önce var olan önerilir). 11111111111 kimlik sayılmaz. */
  function candidatesOf(party) {
    const taxNo = party.taxNo && party.taxNo !== ANONYMOUS_TCKN ? party.taxNo : "";
    const phones = phoneKeys(party.phone);
    const name = foldPersonName(party.name);
    const found = [];
    for (const row of store.all("SELECT id, name, ref_no AS refNo, phone, tax_no AS taxNo, type, status FROM accounts WHERE deleted_at IS NULL ORDER BY rowid")) {
      const reasons = [taxNo && String(row.taxNo || "").replace(/\s+/g, "") === taxNo ? "taxNo" : "", phones.size && [...phoneKeys(row.phone)].some(key => phones.has(key)) ? "phone" : "", name && foldPersonName(row.name) === name ? "name" : ""].filter(Boolean);
      if (reasons.length) found.push({ ...row, typeLabel: ACCOUNT_TYPES[row.type] || "", reasons });
    }
    const rank = { taxNo: 0, phone: 1, name: 2 };
    return found.sort((a, b) => rank[a.reasons[0]] - rank[b.reasons[0]] || b.reasons.length - a.reasons.length).slice(0, 20);
  }
  /** Siparişin carisi: teklifinki, kullanıcının seçtiği ya da yeni açılan. İşlemin içinde. */
  function accountFor(user, row, party, body) {
    if (row.accountId && accounts().exists(row.accountId)) return { id: row.accountId, created: false };
    const chosen = text(body.accountId);
    if (chosen) {
      if (!accounts().exists(chosen)) throw invalid("Seçilen cari bulunamadı; silinmiş olabilir. Başka cari seçin.", "accountId");
      return { id: chosen, created: false };
    }
    const canCreate = canUser(user, "accounts.manage");
    const candidates = candidatesOf(party);
    const seen = new Set(Array.isArray(body.seen) ? body.seen.map(String) : []);
    if (candidates.length && !(body.newAccount === true && candidates.every(item => seen.has(item.id))))
      throw new HttpError(409, `“${party.name}” için kayıtlı cari olabilir. Aynı müşteriyse listeden seçin; değilse yeni cari açın.`, { code: "account-candidates", candidates, canCreate });
    if (!canCreate) throw new HttpError(403, `“${party.name}” için cari açılması gerekiyor; Cari Yönetimi yetkiniz yok. Var olan cariyi seçin ya da cariyi yetkili birine açtırıp yeniden Kabul Edildi'ye basın.`, { code: "account-create-denied" });
    return { id: accounts().createFromOffer(user, party, row.number), created: true };
  }
  function acceptLines(row, body) {
    const lines = linesOf(row.id);
    const given = new Map();
    for (const item of Array.isArray(body.lines) ? body.lines : []) {
      const line = lines.findIndex(own => own.id === text(item?.id));
      if (line < 0) throw new HttpError(409, `${row.number} siz bakarken değişti: satır teklifte yok. Teklifi yeniden açıp tekrar deneyin.`, { code: "offer-stale", updatedAt: row.updatedAt });
      const qty = qtyInput(item.qty, `${line + 1}. kalem`, line, { zero: true });
      if (qty > lines[line].qty) throw new HttpError(400, `“${lines[line].name}”: teklifte ${qtyText(lines[line].qty)} ${lines[line].unit} var; kabulde miktar artırılamaz. Fazlası için sipariş açıldıktan sonra Düzenle'yi kullanın.`, { code: "accept-qty", line });
      given.set(lines[line].id, qty);
    }
    const out = lines.map(line => ({ ...line, id: "", sourceLineId: line.id, qty: given.get(line.id) ?? line.qty })).filter(line => line.qty > 0);
    if (!out.length) throw new HttpError(400, "Siparişe geçecek kalem kalmadı; en az bir kalemin miktarını yazın. Müşteri vazgeçtiyse Reddedildi'yi kullanın.", { code: "accept-qty", line: 0 });
    return out;
  }
  function accept(user, id, body) {
    const row = find(id, "offer");
    const born = orderOf(row.id);
    if (born) throw acceptedError(row, born, `${row.number} zaten kabul edildi; ${born.number} siparişi açıldı. İkinci sipariş açılmaz.`);
    if (row.status === "rejected") throw new HttpError(409, rejectedText(row), { code: "offer-rejected" });
    staleAt(body, row);
    if (row.validUntil && row.validUntil < today() && body.expiredOk !== true) throw new HttpError(409, `Teklifin süresi ${onDay(row.validUntil)} doldu. Yine de kabul edilsin mi?`, { code: "offer-expired", validUntil: row.validUntil });
    const notices = [];
    const party = parseJson(row.partyJson, {});
    const lines = acceptLines(row, body);
    // Ürünü sonradan silinmiş satır serbest satır olarak geçer (faturada stok düşmez); söylenir.
    const alive = itemsOf(lines);
    for (const line of lines) {
      if (!line.itemId || (alive.get(line.itemId) && !alive.get(line.itemId).deletedAt)) continue;
      line.itemId = "";
      notices.push(`“${line.name}” stoktan silinmiş; siparişe stoksuz satır olarak yazıldı, faturada stok düşmez.`);
    }
    const head = headInput(
      { ...row, pricesIncludeVat: Boolean(row.vatIncluded), issueDate: body.orderDate === undefined ? today() : body.orderDate, deliveryDate: body.deliveryDate === undefined ? row.deliveryDate : body.deliveryDate },
      { kind: "order", today: today(), validDays: 0, pricesIncludeVat: false },
    );
    const computed = computeLines(lines, head);
    const account = accountFor(user, row, party, body);
    const accountRow = accounts().accountRow(account.id);
    const doc = { kind: "order", ...head, accountId: account.id, party: partyFromAccount(accountRow, party.contact || ""), lines: computed, totals: totalsOf(computed, head.pricesIncludeVat) };
    const order = insertDoc(user, doc, { sourceId: row.id });
    setStatus(user, row, "accepted");
    audit(user, "offer.accepted", row.id, { ...docInfo(row), orderId: order.id, orderNumber: order.number, accountId: account.id, accountCreated: account.created });
    audit(user, "order.created", order.id, { ...docInfo({ ...doc, number: order.number }), from: row.number });
    return { offerId: row.id, orderId: order.id, account: { id: account.id, name: accountRow.name, created: account.created }, notices };
  }

  // ---------- Liste ----------
  const listQuery = params => {
    const kind = params.get("kind") === "order" ? "order" : "offer";
    const day = key => (isIsoDate(text(params.get(key))) ? text(params.get(key)) : "");
    return {
      kind,
      state: Object.hasOwn(STATES[kind], text(params.get("state"))) ? text(params.get("state")) : "",
      from: day("from"),
      to: day("to"),
      account: text(params.get("account")).slice(0, 120),
      item: text(params.get("item")).slice(0, 120),
      q: text(params.get("q")).slice(0, 120),
      sort: SORTS.has(text(params.get("sort"))) ? text(params.get("sort")) : "date",
    };
  };
  function list(query) {
    const where = ["d.kind = ?", "d.deleted_at IS NULL"];
    const args = [query.kind];
    const add = (sql, value) => {
      if (!value) return;
      where.push(sql);
      args.push(value);
    };
    add("d.issue_date >= ?", query.from);
    add("d.issue_date <= ?", query.to);
    add("d.account_id = ?", query.account);
    add("d.id IN (SELECT doc_id FROM trade_doc_lines WHERE item_id = ?)", query.item);
    let rows = store.all(`${DOC_SQL} WHERE ${where.join(" AND ")}`, ...args).map(row => ({ ...row, party: parseJson(row.partyJson, {}) }));
    const lower = value => String(value ?? "").toLocaleLowerCase("tr-TR");
    const needle = lower(query.q).trim();
    if (needle) {
      const hits = new Set(store.all("SELECT l.doc_id AS id, l.name, l.code FROM trade_doc_lines l JOIN trade_docs d ON d.id = l.doc_id WHERE d.kind = ?", query.kind).filter(line => lower(`${line.name} ${line.code}`).includes(needle)).map(line => line.id));
      rows = rows.filter(row => hits.has(row.id) || lower(`${row.number} ${row.party.name} ${row.party.contact} ${row.party.phone} ${row.party.taxNo} ${row.note}`).includes(needle));
    }
    const day = today();
    let unreadable = "";
    const linked = new Map(); // teklif → siparişi, sipariş → teklifi
    if (query.kind === "offer") {
      for (const order of store.all("SELECT id, number, source_id AS sourceId FROM trade_docs WHERE kind = 'order' AND source_id <> '' AND deleted_at IS NULL")) linked.set(order.sourceId, { id: order.id, number: order.number });
      for (const row of rows) row.state = offerState(row, linked.has(row.id), day);
    } else {
      const ids = JSON.stringify(rows.map(row => row.id));
      const lineRows = store.all("SELECT id, doc_id AS docId FROM trade_doc_lines WHERE doc_id IN (SELECT value FROM json_each(?))", ids);
      const left = orderRemaining(lineRows.map(line => line.id));
      unreadable = left.unreadable;
      const byDoc = new Map(rows.map(row => [row.id, []]));
      for (const line of lineRows) byDoc.get(line.docId).push(left.lines.get(line.id));
      const sources = new Map(store.all("SELECT s.id, s.number FROM trade_docs s WHERE s.id IN (SELECT d.source_id FROM trade_docs d WHERE d.kind = 'order' AND d.source_id <> '')").map(row => [row.id, row]));
      for (const row of rows) {
        row.state = orderState(row, byDoc.get(row.id), unreadable);
        if (sources.has(row.sourceId)) linked.set(row.id, sources.get(row.sourceId));
      }
    }
    const counts = { all: rows.length, ...Object.fromEntries(Object.keys(STATES[query.kind]).map(state => [state, 0])) };
    for (const row of rows) counts[row.state] += 1;
    if (query.state) rows = rows.filter(row => row.state === query.state);
    const collator = new Intl.Collator("tr", { numeric: true, sensitivity: "base" });
    const newest = (a, b) => (a.issueDate === b.issueDate ? b.year - a.year || b.seq - a.seq : a.issueDate < b.issueDate ? 1 : -1);
    const compare = {
      date: newest,
      number: (a, b) => b.year - a.year || b.seq - a.seq,
      party: (a, b) => collator.compare(a.party.name || "", b.party.name || "") || newest(a, b),
      amount: (a, b) => b.payableTotal - a.payableTotal || newest(a, b),
      valid: (a, b) => ((a.validUntil || "9999") < (b.validUntil || "9999") ? -1 : a.validUntil === b.validUntil ? newest(a, b) : 1),
    }[query.sort];
    rows.sort(compare);
    // Para birimleri birbirine eklenmez: her birinin ayrı toplamı.
    const sums = new Map();
    const cents = value => Math.round((Number(value) || 0) * 100);
    for (const row of rows) {
      const sum = sums.get(row.currency) || { currency: row.currency, count: 0, net: 0, vat: 0, payable: 0 };
      sum.count += 1;
      sum.net += cents(row.netTotal);
      sum.vat += cents(row.vatTotal);
      sum.payable += cents(row.payableTotal);
      sums.set(row.currency, sum);
    }
    const order = Object.keys(CURRENCIES);
    return {
      kind: query.kind,
      items: rows.map(row => ({
        id: row.id, kind: row.kind, number: row.number, issueDate: row.issueDate, validUntil: row.validUntil, deliveryDate: row.deliveryDate, state: row.state, stateLabel: STATES[row.kind][row.state],
        accountId: row.accountId, partyName: row.party.name || "", phone: row.party.phone || "", currency: row.currency, net: row.netTotal, vat: row.vatTotal, payable: row.payableTotal,
        source: row.kind === "order" ? linked.get(row.id) || null : null, order: row.kind === "offer" ? linked.get(row.id) || null : null, updatedAt: row.updatedAt,
      })),
      counts,
      totals: {
        count: rows.length,
        byCurrency: [...sums.values()].sort((a, b) => order.indexOf(a.currency) - order.indexOf(b.currency)).map(sum => ({ ...sum, net: sum.net / 100, vat: sum.vat / 100, payable: sum.payable / 100 })),
      },
      remainingError: unreadable ? archiveText(unreadable) : "",
    };
  }

  // ---------- Uçlar: okuma ----------
  router.get(`${BASE}/meta`, async ({ req, res }) => {
    const user = viewer(req);
    ok(res, {
      today: today(),
      defaults: defaults(),
      currencies: Object.entries(CURRENCIES).map(([id, { label, symbol }]) => ({ id, label, symbol })),
      vatRates: VAT_RATES,
      units: UNITS,
      states: Object.fromEntries(Object.entries(STATES).map(([kind, states]) => [kind, Object.entries(states).map(([id, label]) => ({ id, label }))])),
      canManage: canUser(user, "offers.manage"),
      canCreateAccount: canUser(user, "accounts.manage"),
      canViewInvoices: canUser(user, "invoices.view"),
      // WhatsApp ve e-posta metnindeki ad: belgenin başlığındakiyle aynı.
      sellerName: sellerHead({ seller: invoices()?.settings?.()?.seller || {}, signLines: reportHeader.signLines(), officeName: store.setting("office.name", "") || "" }).name || "",
    });
  });
  router.get(`${BASE}/items`, async ({ req, res, url }) => {
    viewer(req);
    ok(res, { items: invoices().searchItems(url.searchParams.get("q")) });
  });
  router.get(BASE, async ({ req, res, url }) => {
    const user = viewer(req);
    const limit = Math.min(5000, Math.max(1, Math.trunc(Number(url.searchParams.get("limit")) || 200)));
    const offset = Math.max(0, Math.trunc(Number(url.searchParams.get("offset")) || 0));
    const data = list(listQuery(url.searchParams));
    const total = data.items.length;
    ok(res, { ...data, items: data.items.slice(offset, offset + limit), total, offset, limit, hasMore: offset + limit < total, canManage: canUser(user, "offers.manage") });
  });
  const inline = url => url.searchParams.get("download") !== "1";
  const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const periodText = query => (query.from || query.to ? `${query.from ? dayText(query.from) : "…"} – ${query.to ? dayText(query.to) : "…"}` : "Tüm Tarihler");
  const listOutput = url => {
    const query = listQuery(url.searchParams);
    const data = list(query);
    return { ...data, title: query.kind === "order" ? "Sipariş Listesi" : "Teklif Listesi", subtitle: [periodText(query), query.state ? STATES[query.kind][query.state] : "", `${data.totals.count} belge`].filter(Boolean).join(" · ") };
  };
  router.get(`${BASE}/liste.pdf`, async ({ req, res, url }) => {
    const user = viewer(req);
    const data = listOutput(url);
    sendBuffer(res, offerListPdf(data, { now: clock(), header: reportHeader.pdf(), userName: user.display_name || user.username || "" }), { type: "application/pdf", name: `${data.title}.pdf`, inline: inline(url) });
  });
  router.get(`${BASE}/liste.xlsx`, async ({ req, res, url }) => {
    viewer(req);
    const data = listOutput(url);
    sendBuffer(res, offerListXlsx(data, { now: clock(), preamble: reportHeader.extraPreamble(data.title) }), { type: XLSX, name: `${data.title}.xlsx`, inline: false });
  });
  const printable = (id, user) => {
    const doc = detail(id, user);
    const name = `${doc.number} ${doc.party.name || ""}`.replace(/[^\p{L}\p{N} _.-]+/gu, "-").trim().slice(0, 120);
    const own = invoices()?.settings?.()?.seller || {};
    return { doc, name, options: { seller: own, signLines: reportHeader.signLines(), officeName: store.setting("office.name", "") || "", now: clock() } };
  };
  router.get(`${BASE}/:id/belge.pdf`, async ({ req, res, params, url }) => {
    const { doc, name, options } = printable(params.id, viewer(req));
    sendBuffer(res, offerPdf(doc, options), { type: "application/pdf", name: `${name}.pdf`, inline: inline(url) });
  });
  router.get(`${BASE}/:id/belge.xlsx`, async ({ req, res, params }) => {
    const { doc, name, options } = printable(params.id, viewer(req));
    sendBuffer(res, offerXlsx(doc, options), { type: XLSX, name: `${name}.xlsx`, inline: false });
  });
  // Kopyala: kaydedilmemiş form gövdesi; kaynak, durum ve fatura bağı TAŞINMAZ (kural 4).
  router.get(`${BASE}/:id/copy`, async ({ req, res, params }) => {
    viewer(req);
    const row = find(params.id);
    const party = parseJson(row.partyJson, {});
    const alive = row.accountId && accounts().exists(row.accountId);
    const lines = linesOf(row.id);
    const items = itemsOf(lines);
    const notices = row.accountId && !alive ? [`“${party.name}” carisi silinmiş; cariyi yeniden seçin.`] : [];
    const day = today();
    const span = row.validUntil ? Math.max(0, Math.round((Date.parse(row.validUntil) - Date.parse(row.issueDate)) / 86_400_000)) : 0;
    ok(res, {
      kind: row.kind, accountId: alive ? row.accountId : "", party, issueDate: day, validUntil: row.validUntil ? addDays(day, span) : "", deliveryDate: "", paymentTerms: row.paymentTerms, deliveryTerms: row.deliveryTerms, note: row.note,
      currency: row.currency, rate: row.currency === "TRY" ? 1 : row.rate, pricesIncludeVat: Boolean(row.vatIncluded), discountRate: row.discountRate,
      lines: lines.map(line => ({ id: "", itemId: items.get(line.itemId)?.deletedAt ? "" : line.itemId, code: line.code, name: line.name, description: line.description, unit: line.unit, qty: line.qty, unitPrice: line.unitPrice, discountRate: line.discountRate, vatRate: line.vatRate })),
      notices,
    });
  });
  router.get(`${BASE}/:id`, async ({ req, res, params }) => {
    const user = viewer(req);
    ok(res, detail(params.id, user));
  });

  // ---------- Uçlar: yazma ----------
  router.post(`${BASE}/calc`, async ({ req, res }) => {
    viewer(req);
    const body = (await readJson(req, { limit: 2_000_000 })) || {};
    const base = defaults();
    const kind = body.kind === "order" ? "order" : "offer";
    const head = headInput({ ...body, issueDate: undefined, validUntil: "", deliveryDate: "" }, { kind, today: today(), validDays: 0, pricesIncludeVat: base.pricesIncludeVat });
    // Kayıtlı satır (ürünü sonradan silinmiş olsa da) hesaplanabilsin diye ürün denetimi burada yapılmaz; hesap ürüne bağlı değildir.
    const lines = computeLines(linesInput((Array.isArray(body.lines) ? body.lines : []).map(line => (line && typeof line === "object" ? { ...line, itemId: "", name: text(line.name) || "-" } : line)), { itemsById: new Map(), defaultVat: base.vatRate }), head);
    const totals = totalsOf(lines, head.pricesIncludeVat);
    ok(res, { currency: head.currency, lines: lines.map(({ base: gross_, discount, net, vat, gross }) => ({ base: gross_, discount, net, vat, gross })), totals, amountInWords: amountInWords(totals.payable, head.currency) });
  });
  const requestOf = (req, body, user, scope) => {
    const key = requests.key(user, scope, req.headers["x-hof-request"] || body.requestId);
    return { key, hash: key ? bodyHash(body) : "" };
  };
  const goneError = () => new HttpError(409, "Bu formla kaydedilen belge sonradan silindi; yeniden kaydetmek için yeni bir form açın.", { code: "request-id-gone" });
  const numberById = id => store.get("SELECT number FROM trade_docs WHERE id = ? AND deleted_at IS NULL", id)?.number || "";
  /** Aynı isteğin yinelenmesi: önceki belgenin kimliği ya da "". Belge sonradan silindiyse yenisi açılmaz. */
  const priorOf = ({ key, hash }, message) => {
    const prior = requests.lookup(key, hash, refId => {
      if (!numberById(refId)) throw goneError();
      return message(numberById(refId));
    });
    if (prior && !numberById(prior.refId)) throw goneError();
    return prior?.refId || "";
  };
  router.post(BASE, async ({ req, res }) => {
    const user = editor(req);
    const body = (await readJson(req, { limit: 2_000_000 })) || {};
    if (!["offer", "order"].includes(body.kind)) throw invalid("Belge türü teklif ya da sipariş olmalı.", "kind");
    const request = requestOf(req, body, user, "offer.create");
    const prior = priorOf(request, number => `Bu form zaten kaydedildi (${number}); sonradan yapılan değişiklik yeni belge açmaz. Kayıtlı belgeyi açıp Düzenle'yi kullanın.`);
    if (prior) return ok(res, { ...detail(prior, user), replayed: true });
    const id = store.tx(() => {
      const doc = docInput(body, body.kind);
      const written = insertDoc(user, doc);
      requests.remember(request.key, request.hash, written.id);
      audit(user, body.kind === "order" ? "order.created" : "offer.created", written.id, docInfo({ ...doc, number: written.number }));
      return written.id;
    });
    changed(user, id);
    ok(res, detail(id, user));
  });
  router.put(`${BASE}/settings`, async ({ req, res }) => {
    const user = editor(req);
    const body = (await readJson(req)) || {};
    const days = typeof body.validDays === "number" ? body.validDays : /^\d+$/.test(text(body.validDays)) ? Number(body.validDays) : Number.NaN;
    if (!Number.isInteger(days) || days < 0 || days > 365) throw invalid("Geçerlilik günü 0 ile 365 arasında tam sayı olmalı.", "validDays");
    const previous = validDays();
    if (days !== previous)
      store.tx(() => {
        store.setSetting(VALID_DAYS_KEY, String(days));
        audit(user, "offer.settings.updated", "offer.settings", { validDays: days, previous });
      });
    ok(res, { validDays: days });
  });
  router.put(`${BASE}/:id`, async ({ req, res, params }) => {
    const user = editor(req);
    find(params.id);
    const body = (await readJson(req, { limit: 2_000_000 })) || {};
    const wrote = store.tx(() => {
      const row = find(params.id);
      if (row.kind === "offer") assertOfferOpen(row);
      const doc = docInput(body, row.kind, row);
      if (row.kind === "order") assertOrderEdit(row, doc);
      // "Değişiklik yok" sürüm denetiminden önce: yanıtı kopan kendi kaydının yeniden gönderimi 409 almaz (routes/stock.mjs'teki desen).
      if (!differs(row, doc)) return false;
      staleAt(body, row);
      updateDoc(user, row, doc);
      audit(user, row.kind === "order" ? "order.updated" : "offer.updated", row.id, { ...docInfo({ ...doc, number: row.number }), previousPayable: row.payableTotal });
      return true;
    });
    if (wrote) changed(user, params.id);
    ok(res, detail(params.id, user));
  });
  router.delete(`${BASE}/:id`, async ({ req, res, params, url }) => {
    const user = editor(req);
    const done = store.tx(() => {
      const row = find(params.id);
      staleAt(url.searchParams.has("updatedAt") ? { updatedAt: url.searchParams.get("updatedAt") } : {}, row);
      let offer = null;
      if (row.kind === "offer") {
        const order = orderOf(row.id);
        if (order) throw acceptedError(row, order);
      } else {
        const ids = linesOf(row.id).map(line => line.id);
        const linked = linkedInvoices(ids);
        const block = deleteText(row, linked.invoices);
        if (block) throw new HttpError(409, block, { code: "order-invoiced", invoices: linked.invoices.filter(invoice => invoice.status !== "cancelled").map(invoice => invoice.number) });
        if (linked.unreadable) throw unknownRemaining(linked.unreadable);
        offer = row.sourceId ? store.get("SELECT id, number FROM trade_docs WHERE id = ? AND deleted_at IS NULL", row.sourceId) || null : null;
      }
      store.run("UPDATE trade_docs SET deleted_by = ?, deleted_at = ? WHERE id = ?", user.id, now(), row.id);
      audit(user, row.kind === "order" ? "order.deleted" : "offer.deleted", row.id, docInfo(row));
      return { id: row.id, deleted: true, offer };
    });
    changed(user, done.id);
    ok(res, done);
  });
  router.post(`${BASE}/:id/accept`, async ({ req, res, params }) => {
    const user = editor(req);
    const body = (await readJson(req, { limit: 1_000_000 })) || {};
    const request = requestOf(req, body, user, "offer.accept");
    const reply = result => ({ offer: detail(result.offerId, user), order: detail(result.orderId, user), account: result.account, notices: result.notices });
    const prior = priorOf(request, number => `Bu teklif zaten kabul edildi; ${number} siparişi açıldı.`);
    if (prior) {
      const order = find(prior, "order");
      return ok(res, { ...reply({ offerId: order.sourceId, orderId: order.id, account: { id: order.accountId, name: parseJson(order.partyJson, {}).name, created: false }, notices: [] }), replayed: true });
    }
    const result = store.tx(() => {
      const accepted = accept(user, params.id, body);
      requests.remember(request.key, request.hash, accepted.orderId);
      return accepted;
    });
    changed(user, result.offerId);
    if (result.account.created) events?.publish("workspace.changed", { kind: "accounts", accountId: result.account.id, actorId: user.id, actorName: user.display_name }, { except: user.id });
    ok(res, reply(result));
  });
  /** Yalnız durumu değişen uçlar (ret, reddi geri al, Kalanı Kapat, Yeniden Aç). act: row → { status, extra?, type }. */
  const transition = (name, kind, act) =>
    router.post(`${BASE}/:id/${name}`, async ({ req, res, params }) => {
      const user = editor(req);
      const body = (await readJson(req)) || {};
      store.tx(() => {
        const row = find(params.id, kind);
        act(user, row, body);
      });
      changed(user, params.id);
      ok(res, detail(params.id, user));
    });
  const wrongState = message => new HttpError(409, message, { code: "offer-state" });
  transition("reject", "offer", (user, row, body) => {
    assertOfferOpen(row);
    staleAt(body, row);
    setStatus(user, row, "rejected");
    audit(user, "offer.rejected", row.id, docInfo(row));
  });
  transition("reopen", "offer", (user, row, body) => {
    if (row.status !== "rejected") throw wrongState(`${row.number} reddedilmiş değil; geri alınacak ret yok.`);
    staleAt(body, row);
    setStatus(user, row, "open");
    audit(user, "offer.reopened", row.id, docInfo(row));
  });
  transition("close", "order", (user, row, body) => {
    if (row.status === "closed") throw wrongState(`${row.number} zaten kapatılmış.`);
    staleAt(body, row);
    const left = orderRemaining(linesOf(row.id).map(line => line.id));
    if (left.unreadable) throw unknownRemaining(left.unreadable);
    if ([...left.lines.values()].every(line => line.remaining <= 0)) throw wrongState(`${row.number} siparişinin tamamı faturalandı; kapatılacak kalan yok.`);
    setStatus(user, row, "closed", { closed_at: now(), closed_by: user.id });
    audit(user, "order.closed", row.id, docInfo(row));
  });
  transition("open", "order", (user, row, body) => {
    if (row.status !== "closed") throw wrongState(`${row.number} kapatılmış değil.`);
    staleAt(body, row);
    if (!accounts().exists(row.accountId)) throw wrongState(`${row.number} siparişinin carisi silinmiş. Önce Silinenler'den cariyi geri yükleyin.`);
    setStatus(user, row, "open", { closed_at: "", closed_by: "" });
    audit(user, "order.opened", row.id, docInfo(row));
  });

  // ---------- Öbür modüller ----------
  /** Cari / ürün silmenin engeli (kural 16): açık teklif ve sipariş. Dönüş: null ya da { message, numbers }. */
  const openDocs = (sql, ...args) => store.all(`SELECT d.id, d.kind, d.number FROM trade_docs d WHERE d.deleted_at IS NULL AND d.status = 'open' AND ${sql} ORDER BY d.kind, d.year, d.seq`, ...args);
  function accountBlock(accountId) {
    // Süresi dolmuş teklif engel değildir (durumu okurken hesaplanır; veri tabanında 'open' durur).
    let rows = openDocs("d.account_id = ? AND d.account_id <> '' AND (d.kind = 'order' OR d.valid_until = '' OR d.valid_until >= ?)", accountId, today());
    // Siparişte ölçü KALANDIR (saklanan durum değil): tamamı faturalanan sipariş açık durur, Kalanı Kapat da yapılamaz; carinin engeli o faturadır (yıl sonundan sonra arşivdedir).
    const lines = store.all("SELECT id, doc_id AS docId FROM trade_doc_lines WHERE doc_id IN (SELECT value FROM json_each(?))", JSON.stringify(rows.filter(row => row.kind === "order").map(row => row.id)));
    const left = orderRemaining(lines.map(line => line.id));
    const waiting = new Set(lines.filter(line => left.unreadable || left.lines.get(line.id).remaining > 0).map(line => line.docId));
    rows = rows.filter(row => row.kind === "offer" || waiting.has(row.id));
    if (!rows.length) return null;
    const offers = rows.filter(row => row.kind === "offer").length;
    const what = offers === rows.length ? "teklifi" : offers ? "teklifi ve siparişi" : "siparişi";
    const numbers = rows.map(row => row.number);
    return { message: `Bu carinin açık ${what} var (${listText(numbers)}); cari silinmez. ${offers ? "Teklifi Reddedildi olarak işaretleyin ya da silin." : ""}${offers && offers < rows.length ? " " : ""}${offers < rows.length ? `Siparişte ${closeHint(lines.filter(line => waiting.has(line.docId)), left)} ya da siparişi silin.` : ""}`, numbers };
  }
  function itemBlock(item) {
    const lines = store.all("SELECT l.id, d.id AS docId, d.number FROM trade_doc_lines l JOIN trade_docs d ON d.id = l.doc_id WHERE l.item_id = ? AND l.item_id <> '' AND d.kind = 'order' AND d.status = 'open' AND d.deleted_at IS NULL ORDER BY d.year, d.seq", item.id);
    if (!lines.length) return null;
    const left = orderRemaining(lines.map(line => line.id));
    const open = lines.filter(line => left.unreadable || left.lines.get(line.id).remaining > 0);
    if (!open.length) return null;
    const numbers = [...new Set(open.map(line => line.number))];
    // Düğmenin adı siparişin BÜTÜN satırlarına bakar: ürünün kendi satırı faturalanmamış olsa da başka satırı faturalanmış olabilir.
    const all = store.all("SELECT id, doc_id AS docId FROM trade_doc_lines WHERE doc_id IN (SELECT value FROM json_each(?))", JSON.stringify([...new Set(open.map(line => line.docId))]));
    return { message: `“${item.name}” açık siparişte (${listText(numbers)}); ürün silinmez. Önce siparişi faturalayın, ${closeHint(all, orderRemaining(all.map(line => line.id)))} ya da satırı siparişten çıkarın.`, numbers };
  }
  // Silinenler (routes/trash.mjs).
  const deletedList = () =>
    store.all(`SELECT d.id, d.kind, d.number, d.party_json AS partyJson, d.payable_total AS payable, d.currency, d.issue_date AS issueDate, d.deleted_at AS deletedAt, d.deleted_by AS actorId, COALESCE(u.display_name, '') AS actorName
      FROM trade_docs d LEFT JOIN users u ON u.id = d.deleted_by WHERE d.deleted_at IS NOT NULL`).map(row => ({
      id: `${row.kind}:${row.id}`,
      kind: row.kind,
      title: [row.number, parseJson(row.partyJson, {}).name].filter(Boolean).join(" · "),
      detail: `${new Intl.NumberFormat("tr-TR", { style: "currency", currency: row.currency }).format(row.payable || 0)} · ${dayText(row.issueDate)}`,
      deletedAt: row.deletedAt,
      actorId: row.actorId,
      actorName: row.actorName,
      restorable: true,
      note: row.kind === "order" ? "Siparişler listesine kendi numarasıyla geri döner; para ve stok değişmez." : "Teklifler listesine kendi numarasıyla geri döner; para ve stok değişmez.",
    }));
  function restoreDeleted(user, kind, id) {
    const message = store.tx(() => {
      const row = store.get(`${DOC_SQL} WHERE d.id = ? AND d.kind = ? AND d.deleted_at IS NOT NULL`, id, kind);
      if (!row) throw new HttpError(404, `Bu ${kind === "order" ? "sipariş" : "teklif"} zaten geri yüklenmiş.`);
      const name = parseJson(row.partyJson, {}).name || "";
      if (row.status === "open" && row.accountId && !accounts().exists(row.accountId)) throw new HttpError(409, `${row.number} belgesinin carisi (“${name}”) silinmiş. Önce cariyi geri yükleyin.`);
      const offer = kind === "order" && row.sourceId ? store.get(`${DOC_SQL} WHERE d.id = ? AND d.deleted_at IS NULL`, row.sourceId) : null;
      const other = row.sourceId ? orderOf(row.sourceId) : null;
      if (other) throw new HttpError(409, `${row.number} geri yüklenmedi: ${offer ? `${offer.number} teklifi` : "aynı teklif"} yeniden kabul edilmiş, ${other.number} siparişi açık. İkisi birden gerekiyorsa ${other.number} üzerinden Kopyala ile yeni sipariş açın.`);
      store.run("UPDATE trade_docs SET deleted_by = NULL, deleted_at = NULL, updated_by = ?, updated_at = ? WHERE id = ?", user.id, stampAfter(row.updatedAt), row.id);
      if (offer && offer.status !== "accepted") setStatus(user, offer, "accepted");
      audit(user, kind === "order" ? "order.restored" : "offer.restored", row.id, docInfo(row));
      return `${row.number} geri geldi.${offer && offer.status !== "accepted" ? ` ${offer.number} teklifi yeniden Kabul Edildi oldu.` : ""}`;
    });
    changed(user, id);
    return message;
  }
  return { orderRemaining, orderedQty, linkedInvoices, unknownRemaining, accountBlock, itemBlock, deletedList, restoreDeleted, detail };
}
