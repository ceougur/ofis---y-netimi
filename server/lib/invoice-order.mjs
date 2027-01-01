// 2.5.8 Siparişten fatura: bağ, kalan ve ret kuralları (docs/devir/2.5.8-TEKLIF-PLANI.md kural 3–8, 14–16). Bağ SATIRDADIR (invoice_lines.order_line_id → trade_doc_lines.id); fatura bir siparişten yazılır.
// Kalan saklanmaz (lib/order-remaining.mjs); denetim faturanın yazıldığı işlemin İÇİNDE yapılır: iki kişi aynı kalanı aynı anda faturalarsa ikincisi 409 alır.
// Para yolu değişmez: burada hiçbir şey yazılmaz, yalnız bağ ve ret.
import { HttpError, text } from "./http.mjs";
import { unitLabel } from "./units.mjs";

const LINKABLE = new Set(["sale"]);
const round3 = value => Math.round((Number(value) || 0) * 1000) / 1000;
const qtyText = value => new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 3 }).format(round3(value));

/** Fatura satırı siparişin satırını göstermeyi sürdürür mü: ürünü ya da birimi değişen satır kopar; siparişteki stoksuz satıra ürün seçmek koparmaz (kural 4). */
export const linkHolds = (own, line) => Boolean(own) && unitLabel(own.unit) === unitLabel(line.unit) && (!own.itemId || own.itemId === (line.itemId || ""));

/** offers: teklif modülü (routes/offers.mjs) — istek anında. renewing: Devri Yenile oturumu. */
export function createInvoiceOrder({ store, offers = () => null, renewing = () => false }) {
  const HEAD = "d.id, d.number, d.issue_date AS issueDate, d.status, d.account_id AS accountId, d.currency, d.rate, d.deleted_at AS deletedAt";
  /** Sipariş satırları: Map(satır → { id, itemId, unit, name, qty, order }). Silinmiş siparişinki de gelir (order.deletedAt); siparişten çıkarılmış satır yoktur. */
  function linesByIds(ids) {
    const wanted = [...new Set(ids.map(id => String(id || "")).filter(Boolean))];
    if (!wanted.length) return new Map();
    const rows = store.all(`SELECT l.id AS lineId, l.item_id AS itemId, l.unit, l.name, l.qty, ${HEAD} FROM trade_doc_lines l JOIN trade_docs d ON d.id = l.doc_id AND d.kind = 'order' WHERE l.id IN (SELECT value FROM json_each(?))`, JSON.stringify(wanted));
    const orders = new Map();
    return new Map(rows.map(({ lineId, itemId, unit, name, qty, ...head }) => {
      if (!orders.has(head.id)) orders.set(head.id, head);
      return [lineId, { id: lineId, itemId, unit, name, qty: round3(qty), order: orders.get(head.id) }];
    }));
  }
  /** Faturanın bağlı satırları: Map(fatura satırı → sipariş satırı). */
  const linksOf = invoiceId => new Map(store.all("SELECT id, order_line_id AS orderLineId FROM invoice_lines WHERE invoice_id = ? AND order_line_id <> ''", invoiceId).map(row => [row.id, row.orderLineId]));
  const hasLinks = invoiceId => Boolean(store.get("SELECT 1 AS found FROM invoice_lines WHERE invoice_id = ? AND order_line_id <> '' LIMIT 1", invoiceId));
  const orderOf = invoiceId => [...linesByIds([...linksOf(invoiceId).values()]).values()][0]?.order || null;
  const refuse = (message, code, extra = {}) => new HttpError(409, message, { code, ...extra });

  /**
   * Formdan gelen bağları süzer (doc.lines[].orderLineId): kopan satırın bağı düşer (satırda orderBroken: neden), yaşayanlar aynı siparişindir. Dönüş: siparişin başı ya da null. Yazmaz.
   * existing: düzenlenen fatura / taslak; siparişe bağlıysa carisi değişmez (kural 15).
   */
  function resolve(kind, lines, { accountId, existing = null }) {
    const bound = existing && LINKABLE.has(existing.kind) && hasLinks(existing.id) ? orderOf(existing.id) : null;
    if (bound && accountId !== existing.accountId)
      throw refuse(`Bu fatura ${bound.number} siparişinden yazıldı; carisi değiştirilemez. Yanlış cariye yazıldıysa ${existing.status === "draft" ? "taslağı silin" : "faturayı İptal Et ile iptal edin"}, siparişte Düzenle ile cariyi düzeltip yeniden Faturaya Dönüştür'e basın.`, "order-account", { field: "accountId", orderId: bound.id });
    const given = lines.filter(line => line.orderLineId);
    if (!given.length) return null;
    if (!LINKABLE.has(kind)) {
      for (const line of given) line.orderLineId = "";
      return null;
    }
    const found = linesByIds(given.map(line => line.orderLineId));
    let order = null;
    for (const line of given) {
      const own = found.get(line.orderLineId);
      if (!own || own.order.deletedAt) throw refuse(own ? `${own.order.number} siparişi silinmiş; bu siparişten fatura yazılamaz. Önce Yönetim › Silinenler'den siparişi geri yükleyin.` : `Sipariş siz bakarken değişti: “${line.name}” satırı siparişte artık yok. Formu kapatıp siparişten yeniden Faturaya Dönüştür'e basın.`, own ? "order-deleted" : "order-line-missing");
      if (order && order.id !== own.order.id) throw refuse(`Bir fatura tek siparişten yazılır; satırlar ${order.number} ve ${own.order.number} siparişlerinden. Her sipariş için ayrı fatura yazın.`, "order-mixed");
      order = own.order;
      if (linkHolds(own, line)) continue;
      line.orderLineId = "";
      line.orderBroken = unitLabel(own.unit) === unitLabel(line.unit) ? "item" : "unit";
    }
    if (order.accountId !== accountId) throw refuse(`${order.number} siparişi başka carinin; bu siparişin faturası yalnız kendi carisine yazılır.`, "order-account", { field: "accountId", orderId: order.id });
    return lines.some(line => line.orderLineId) ? order : null;
  }
  const closedRefusal = order => refuse(`${order.number} siparişi kapatılmış; bu siparişten fatura ve taslak yazılmaz. Önce sipariş kartında Yeniden Aç'a basın.`, "order-closed", { orderId: order.id });
  const sumsOf = rows => {
    const sums = new Map();
    for (const { orderLineId, qty } of rows) if (orderLineId) sums.set(orderLineId, round3((sums.get(orderLineId) || 0) + (Number(qty) || 0)));
    return sums;
  };
  const savedSums = invoiceId => sumsOf(store.all("SELECT order_line_id AS orderLineId, qty FROM invoice_lines WHERE invoice_id = ? AND order_line_id <> ''", invoiceId));
  const RENEW_WHY = "yeni yılın faturaları bu dosyada görünmediği için siparişin kalanı yanlış çıkardı";

  /** Kalanı aşan satırlar (kural 6). sums: sipariş satırı → bu belgedeki miktar; before: kaydedilmiş faturanın önceki miktarları (yalnız ARTAN satır sorulur); drafts: öbür taslaklar da sayılır. */
  function excessOf(sums, { exceptId = "", before = null, drafts = false } = {}) {
    const wanted = [...sums.keys()].filter(id => !before || sums.get(id) > (before.get(id) || 0));
    if (!wanted.length) return [];
    const left = offers().orderRemaining(wanted, { exceptInvoiceId: exceptId });
    if (left.unreadable) throw offers().unknownRemaining(left.unreadable);
    const names = linesByIds(wanted);
    const out = [];
    for (const id of wanted) {
      const own = left.lines.get(id);
      const free = round3(own.qty - own.invoiced - (drafts ? own.draft : 0));
      if (sums.get(id) > free) out.push({ orderLineId: id, name: names.get(id).name, unit: names.get(id).unit, qty: sums.get(id), remaining: own.remaining, draft: drafts ? own.draft : 0 });
    }
    return out;
  }
  function assertRoom(order, sums, options, confirmed) {
    const over = excessOf(sums, options); // onaylansa da okunur: arşiv açılamıyorsa kalan bilinmez, yazılmaz
    if (!over.length || confirmed) return;
    const lines = over.map(row => `“${row.name}” satırında siparişte kalan ${qtyText(row.remaining)} ${row.unit}${row.draft ? ` (${qtyText(row.draft)} ${row.unit} de taslakta)` : ""}, ${options.restoring ? "bu belgede" : "siz"} ${qtyText(row.qty)} ${options.restoring ? row.unit : "yazdınız"}`);
    throw refuse(`${order.number}: ${lines.join("; ")}.`, "order-exceeds", { orderId: order.id, orderNumber: order.number, over });
  }
  /**
   * Yazma işleminin içinde: siparişe bağlı belgenin yazılabilir olması. draft: taslak yazılıyor; edited: kaydedilmiş faturanın kimliği (Düzenle); selfId: belgenin kendisi; confirmed: "Yine de Kaydet"
   * (eksi stok onayından AYRI alan).
   */
  function assertWrite(doc, { draft = false, edited = "", selfId = "", confirmed = false } = {}) {
    // Kapatılmış siparişin taslağı, bütün satırları siparişten koparılarak da yazılmaz: düzenlenmez, silinir (N7).
    const bound = !edited && selfId ? orderOf(selfId) : null;
    if (bound?.status === "closed") throw closedRefusal(bound);
    if (!doc.order) return;
    const order = [...linesByIds(doc.lines.map(line => line.orderLineId)).values()][0]?.order;
    if (!order || order.deletedAt) throw refuse("Sipariş siz bakarken silindi; bu siparişten fatura yazılamaz. Önce Yönetim › Silinenler'den siparişi geri yükleyin.", "order-deleted");
    const sums = sumsOf(doc.lines);
    const before = edited ? savedSums(edited) : null;
    const grows = !before || [...sums].some(([id, qty]) => qty > (before.get(id) || 0));
    if (grows && renewing()) throw refuse(edited ? `${order.number} siparişinden yazılan faturanın miktarı devir düzeltme oturumunda artırılmaz: ${RENEW_WHY}. Miktar burada azaltılır, fatura iptal edilir; fazlası için oturumu bitirip siparişten çalışma yılında yeni fatura yazın.` : `Devir düzeltme oturumunda siparişten fatura yazılmaz: ${RENEW_WHY}. Oturumu bitirip faturayı çalışma yılında yazın.`, "order-renewing");
    if (!edited && order.status === "closed") throw closedRefusal(order);
    assertRoom(order, sums, { exceptId: selfId || edited, before, drafts: draft }, confirmed);
  }

  /**
   * Silinenler'den dönen faturanın satırlarında bağ (kural 5, 15; N5, N25). Siparişi silinmişse önce sipariş istenir. Siparişin carisi değişmişse fatura bütünüyle, siparişte karşılığı kalmayan satır tek
   * başına BAĞSIZ döner. status: belgenin döneceği durum; kalanı aşıyorsa sorulur (taslakta öbür taslaklar da sayılır, iptal edilmiş belge kalanı etkilemez). Dönüş: bağı düşen satır sayısı.
   */
  function relink(lines, { id, status, accountId, title, confirmed = false }) {
    const found = linesByIds(lines.map(line => line.order_line_id));
    const deleted = [...found.values()].find(own => own.order.deletedAt)?.order;
    if (deleted) throw refuse(`${title} geri yüklenmedi: ${deleted.number} siparişinden yazılmış ve o sipariş de silinmiş. Önce Yönetim › Silinenler'den ${deleted.number} siparişini geri yükleyin, sonra faturayı.`, "order-deleted", { orderId: deleted.id });
    let dropped = 0;
    for (const line of lines) {
      if (!line.order_line_id) continue;
      const own = found.get(line.order_line_id);
      if (own && own.order.accountId === accountId && linkHolds(own, { unit: line.unit, itemId: line.item_id })) continue;
      line.order_line_id = "";
      dropped += 1;
    }
    const order = found.get(lines.find(line => line.order_line_id)?.order_line_id)?.order;
    if (order && ["issued", "draft"].includes(status))
      assertRoom(order, sumsOf(lines.map(line => ({ orderLineId: line.order_line_id, qty: line.qty }))), { exceptId: id, drafts: status === "draft", restoring: true }, confirmed);
    return dropped;
  }

  /**
   * Fatura kartının sipariş bilgisi: { order, links: Map(fatura satırı → sipariş satırı) } ya da null. İptal edilmiş faturada bağ yalnız kopyasının taşıyacağı satırlarda verilir (kural 4; N11).
   */
  function viewOf(invoice, lines) {
    const saved = linksOf(invoice.id);
    if (!saved.size) return null;
    const found = linesByIds([...saved.values()]);
    const own = [...found.values()][0]?.order;
    const order = own ? { id: own.id, number: own.number, issueDate: own.issueDate, deleted: Boolean(own.deletedAt) } : null;
    if (invoice.status !== "cancelled") return { order, links: saved };
    const alive = lines.filter(line => {
      const target = found.get(saved.get(line.id));
      return target && !target.order.deletedAt && target.order.accountId === invoice.accountId && linkHolds(target, line);
    });
    return { order, links: new Map(alive.map(line => [line.id, saved.get(line.id)])) };
  }
  /** Formun sipariş bilgisi (ön hesap): satır satır kalan ve taslakta. exceptId: düzenlenen belge. */
  function formView(doc, exceptId = "") {
    if (!doc.order) return null;
    const left = offers().orderRemaining(doc.lines.map(line => line.orderLineId), { exceptInvoiceId: exceptId });
    const { id, number, currency, rate, status } = doc.order;
    return { id, number, currency, rate, closed: status === "closed", unreadable: left.unreadable, lines: new Map([...left.lines].map(([lineId, own]) => [lineId, { remaining: own.remaining, draft: own.draft }])) };
  }
  return { resolve, assertWrite, relink, viewOf, formView, linksOf, orderLineId: value => text(value).slice(0, 120) };
}
