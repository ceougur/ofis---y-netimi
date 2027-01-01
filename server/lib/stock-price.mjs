// Ürün kartının Alış Fiyatı (2.5.7; S-255-18 = A, S-256-2 = A, S-256-3a = A, S-256-3b): kart tek sayıdır, her alış üstüne yazar. İptal edilen, silinen ya da düzeltilen belgenin fiyatı
// karttaysa fiyat DURAN belgelerden, elle yazılanlardan ve Excel'den yeniden okunur; öbür her durumda karta dokunulmaz. Fiyat GEÇMİŞİ (göç 61) onarılmaz, yalnız okunur.
// Kart (routes/stock.mjs, routes/invoices.mjs), Dönem Kilidi (ledger-snapshots.mjs), yıl sonu devri (devir/plan-reader.mjs, apply.mjs) ve Devri Yenile (devir/renew.mjs) aynı işlevleri çağırır.
//
// OLAY: kartın fiyatını yazan duran alış / fiyatlı giriş (belgenin yazıldığı an), karta elle yazılan ve Excel'den gelen fiyat. En son olay kartın fiyatıdır; olay yoksa TABAN:
//   devredilmemiş dosyada kayıtlı ilk değişiklikten önceki fiyat; devredilmiş dosyada kesim günündeki fiyat (kesimden önceki belgeler arşivdedir, önceki olaylar okunmaz).
import { localDayOf } from "./general-ledger.mjs";
import { devirBaseOf } from "./devir/kurallar.mjs";
import { withArchiveDb } from "./devir/archive-invoices.mjs";
import { DEVIR_YEARS_KEY, devirYearsOfSetting } from "./devir/archives.mjs";
import { leanRows } from "./lean-rows.mjs";
import { createAccess } from "./access.mjs";

/**
 * Devirle budanan belgelerden artık okunamayan fiyatlar; devir ve Devri Yenile yazar: { K, prices, late }.
 * prices: kesim günündeki fiyat { ürün: fiyat }. late: tarihi kesim gününden önce olan ama kartı ondan SONRA yazan son belge { ürün: { at, price } } (Ocak'ta girilen Aralık belgesi) —
 * kesim gününün fiyatı değildir.
 */
export const DEVIR_PRICES_KEY = "devir.stockPrices";

const price4 = value => Math.round((Number(value) || 0) * 10000) / 10000;
/** Birim fiyat dört hanedir: 0,012 ile 0,016 ayrı fiyattır. */
export const samePrice = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) < 0.00005;
const parse = json => {
  try {
    return JSON.parse(json || "{}") || {};
  } catch {
    return {};
  }
};
const has = (store, table) => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table));
const all = (store, sql, ...args) => [...leanRows(store, sql, args)];
const settingOf = (store, key) => store.get("SELECT value FROM settings WHERE key = ?", key)?.value || "";
const byTime = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);

export function devirPricesOf(store) {
  const { K = "", prices = {}, late = {} } = has(store, "settings") ? parse(settingOf(store, DEVIR_PRICES_KEY)) : {};
  return { K, prices, late };
}
export function writeDevirPrices(store, K, prices, at, { late = {}, session } = {}) {
  store.run(
    "INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    DEVIR_PRICES_KEY, JSON.stringify({ K, prices: prices instanceof Map ? Object.fromEntries(prices) : prices, late, session }), at,
  );
}

/** Alış faturasının ürün kartlarına yazdığı fiyatlar: [{ itemId, price }] — aynı ürün birden çok kalemdeyse fiyatlı olan sonuncusu (routes/invoices.mjs writeIssued ile aynı kural). */
export function invoicePricesOf(store, invoiceId) {
  const out = new Map();
  const lines = store.all(
    `SELECT l.item_id AS itemId, l.qty, l.net, i.rate FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id
      WHERE l.invoice_id = ? AND i.kind = 'purchase' AND i.status <> 'draft' AND l.goods = 1 AND l.item_id <> '' AND l.qty > 0 AND l.net > 0 ORDER BY l.seq`, invoiceId,
  );
  for (const line of lines) out.set(line.itemId, linePrice(line.net, line.rate, line.qty));
  return [...out].map(([itemId, price]) => ({ itemId, price }));
}
const linePrice = (net, rate, qty) => {
  const minor = Math.round((Number(net) || 0) * 100);
  return price4((Number(rate) === 1 ? minor : Math.round(minor * (Number(rate) || 1))) / 100 / qty);
};

// Bir okumanın ürüne bağlı olmayan bilgileri (kilit ve devirde bütün ürünler için bir kez okunur).
function contextOf(store) {
  const history = has(store, "stock_price_history");
  const saved = devirPricesOf(store);
  const base = devirBaseOf(settingOf(store, DEVIR_YEARS_KEY));
  const cut = base > saved.K ? { K: base, prices: {}, late: {} } : saved;
  const devirRun = store.all("PRAGMA table_info(stock_moves)").some(column => column.name === "devir_run") ? " AND devir_run = ''" : "";
  // Şirket Verisini Sıfırla hareketleri ve izleri siler, kartlarla fiyat geçmişi kalır: sıfırlamadan önceki fiyatlar okunmaz, taban sıfırlama anındaki karttır.
  const reset = store.get("SELECT MAX(created_at) AS at FROM audit_events WHERE entity_id >= 'sirket-' AND entity_id < 'sirket.' AND type = 'company.reset'")?.at || "";
  return { history, cut: localDayOf(reset) > cut.K ? { K: "", prices: {}, late: {} } : cut, reset, devirRun, imports: importsOf(store), start: history ? store.get("SELECT changed_at AS at FROM stock_price_history ORDER BY id LIMIT 1")?.at || "" : "" };
}
// Excel yüklemeleri. Kendi izinden önceki son iz ile kendi izi arasındaki fiyat değişikliği yüklemenindir (tek işlemdir, araya iz girmez). Kartta zaten duran fiyatı yeniden yazan satır geçmişe düşmez:
// o ürünler izde durur (samePrice; 2.5.7'den önceki yüklemede bilinmez).
function importsOf(store) {
  return all(store, "SELECT rowid AS no, id, created_at AS at, payload_json AS payload FROM audit_events WHERE entity_id = 'import' AND type = 'stock.imported' ORDER BY rowid").map(({ no, payload, ...row }) => ({
    ...row, same: parse(payload).samePrice || [], updated: Number(parse(payload).updated) || 0, after: store.get("SELECT MAX(created_at) AS at FROM audit_events WHERE created_at <= ? AND rowid < ?", row.at, no)?.at || "",
  }));
}
// O andaki fiyat değişikliğini yapan yükleme (yüklemeler zaman sırasında; ikili arama) ya da null.
function importAt(imports, at) {
  let [low, high] = [0, imports.length];
  while (low < high) {
    const mid = (low + high) >> 1;
    if (imports[mid].at < at) low = mid + 1;
    else high = mid;
  }
  return low < imports.length && at > imports[low].after ? imports[low] : null;
}
/**
 * Yüklemede fiyatı kartınkiyle aynı gelen ürün izde anılmalı mı: yalnız o fiyat duran bir alıştan geliyorsa ve o alıştan sonra anılmadıysa (alış iptal edilince fiyat Excel'den kalır). Öbür
 * ürünler yazılmaz: her gün yüklenen büyük liste işlem geçmişini ve yedeği şişirmez.
 */
export function importConfirms(store) {
  const seen = new Map(importsOf(store).flatMap(row => row.same.map(itemId => [itemId, row.at])));
  const bought = new Map(all(
    store,
    `SELECT m.item_id AS id, MAX(COALESCE(m.updated_at, m.created_at)) AS at FROM stock_moves m JOIN stock_items i ON i.id = m.item_id
      WHERE m.kind = 'in' AND m.reason = '' AND m.qty > 0 AND ABS(CASE WHEN m.invoice_id <> '' THEN m.amount / m.qty ELSE m.unit_price END - i.unit_price) < 0.000051 GROUP BY m.item_id`,
  ).map(row => [row.id, row.at]));
  return itemId => bought.has(itemId) && !(seen.get(itemId) > bought.get(itemId));
}

// Olayın o andaki fiyatı (belgenin fiyatı sonradan düzeltilmiş olabilir).
const priceThen = (event, at) => event.changes?.find(change => change.at >= at)?.from ?? event.price;
/**
 * O anda aynı fiyatı taşıyan DAHA YENİ bir alış ya da giriş var mı (S-258-25 = A: kart en son alışın fiyatıdır). Yenilik belgenin gününden okunur, aynı günde yazılış sırasından: 3 Aralık'ın faturası
 * 8 Aralık'ınkinden sonra girilse de en son alış 8 Aralık'ınkidir. Belgenin kendi olayı bilinmiyorsa yok sayılır. day: düzeltilen belgenin yeni günü.
 */
function rebought(events, id, price, at, day = "") {
  const own = events.findLastIndex(event => event.id === id);
  if (own < 0) return false;
  const on = day || events[own].day;
  return events.some((event, index) => event.id !== id && event.kind === "document" && (event.day > on || (event.day === on && index > own)) && samePrice(priceThen(event, at), price));
}
// Geç girilen belge kartın fiyatını değiştirmiyorsa sahibini de değiştirmez: aynı fiyatlı daha yeni günlü alış duruyorsa sırada ondan önce gelir (S-258-25 = A). Dönüş: o alışın yeri ya da -1.
const ownerOf = (events, event, card) => (event.kind === "document" && samePrice(card, priceThen(event, event.at)) ? events.findLastIndex(row => row.kind === "document" && row.day > event.day && samePrice(priceThen(row, event.at), card)) : -1);
/**
 * Fatura Düzenle'si karta yalnız kart o an belgenin eski fiyatını taşıyorsa ve o fiyatla daha yeni bir alış yoksa yazar (routes/invoices.mjs editedCardPrice). Kartın o anki fiyatı DURAN
 * olaylardan okunur, kartın kendisinden değil: sonradan düşen belge o eşitliği bozmuş ya da kurmuş olabilir. Yazmayan düzeltme olay değildir.
 */
function writtenEdits(events, base) {
  const out = [];
  for (const event of events) {
    const last = out.at(-1);
    const card = last ? priceThen(last, event.at) : base;
    if (event.edit) {
      if (samePrice(card, event.edit.from) && !rebought(out, event.id, event.edit.from, event.at)) out.push(event);
      continue;
    }
    const owner = ownerOf(out, event, card);
    out.splice(owner < 0 ? out.length : owner, 0, event);
  }
  return out;
}

const canWriteCard = (store, userId) => createAccess({ store }).can(store.get("SELECT * FROM users WHERE id = ?", userId), "stock.manage");

/** Ürünün fiyat olayları (sırayla) ve tabanı. older: fiyat geçmişi tutulmadan önce yazılıp üstüne yazılmış belgeler (yalnız devredilmemiş dosyada). */
function timelineOf(store, itemId, context) {
  const { cut } = context;
  const card = price4(store.get("SELECT unit_price AS price FROM stock_items WHERE id = ?", itemId)?.price);
  const history = context.history ? all(store, "SELECT old_price AS old, new_price AS next, changed_at AS at FROM stock_price_history WHERE item_id = ? AND changed_at > ? ORDER BY changed_at, id", itemId, context.reset).map(row => ({ at: row.at, old: price4(row.old), next: price4(row.next) })) : [];
  const priceAt = at => history.findLast(row => row.at <= at)?.next ?? history[0]?.old ?? card;
  const events = [];
  // Alış faturaları: belgenin ilk yazıldığı an. Düzenle ile sonradan eklenen ürün o düzeltmede alınmış sayılır.
  const invoices = new Map();
  for (const row of all(
    store,
    `SELECT m.invoice_id AS id, m.amount / m.qty AS price, COALESCE(NULLIF(i.issued_at, ''), m.created_at) AS at, MIN(m.date, i.issue_date) AS day FROM stock_moves m JOIN invoices i ON i.id = m.invoice_id
      WHERE m.item_id = ? AND m.kind = 'in' AND m.reason = '' AND m.invoice_id <> '' AND m.qty > 0 AND m.amount > 0 ORDER BY m.rowid`, itemId,
  )) invoices.set(row.id, { kind: "document", id: row.id, at: row.at, price: price4(row.price), day: row.day });
  // changes: belgenin fiyat düzeltmeleri (at, from: önceki fiyatı) — writtenEdits o andaki fiyatı bunlardan okur.
  for (const event of invoices.values()) {
    const edits = store.all("SELECT created_at AS at, payload_json AS payload FROM audit_events WHERE entity_id = ? AND type = 'invoice.edited' ORDER BY rowid", event.id);
    const changes = [];
    for (const edit of edits) {
      const { added = [], fallen = [] } = parse(edit.payload).stockPrices || {};
      if (added.includes(itemId)) [event.at, changes.length] = [edit.at, 0];
      for (const row of fallen) if (row.itemId === itemId) changes.push({ at: edit.at, from: price4(row.price), priced: row.next > 0 });
    }
    events.push({ ...event, changes, edited: edits.length > 0 });
    for (const change of changes) if (change.priced) events.push({ ...event, changes, at: change.at, edit: change, edited: true });
  }
  // Faturasız girişler: karta yazmayan giriş (fiyatsız, ya da kartı düzeltme yetkisi olmayanın girişi) olay değildir. 2.5.7'den önce iz bunu söylemez: giriş anındaki kart fiyatına bakılır.
  for (const move of all(store, `SELECT id, unit_price AS price, created_at AS at, date AS day FROM stock_moves WHERE item_id = ? AND kind = 'in' AND reason = '' AND invoice_id = '' AND unit_price > 0${context.devirRun} ORDER BY rowid`, itemId)) {
    const traces = store.all("SELECT type, actor_id AS actor, created_at AS at, payload_json AS payload FROM audit_events WHERE entity_id = ? AND type IN ('stock.in', 'stock.return', 'stock.move.updated') ORDER BY rowid", move.id).map(row => ({ ...row, payload: parse(row.payload) }));
    const written = traces.find(row => row.type === "stock.in");
    const marks = traces.map(row => row.payload.cardPrice);
    const event = { kind: "document", id: move.id, at: written?.at || move.at, price: price4(move.price), day: move.day, sure: marks.includes(true), edited: traces.some(row => row.type === "stock.move.updated"),
      changes: traces.filter(row => row.type === "stock.move.updated" && row.payload.previous).map(row => ({ at: row.at, from: price4(row.payload.previous.unitPrice) })) };
    if (!event.sure && traces.some(row => row.type === "stock.return")) continue; // iade olarak açılıp alışa çevrilen hareket karta hiç yazmamıştır
    if (written && !event.sure) {
      const entered = Number(written.payload.unitPrice) || 0;
      if (marks.includes(false) || !(entered > 0)) continue;
      event.sure = samePrice(priceAt(written.at), entered);
      // Fiyatı kartta durmayan girişin üstüne, fiyat geçmişi başlamadan (2.5.2'den önce) yazılmıştır; kartı düzeltme yetkisi olmayanın girişi ise karta hiç geçmemiştir.
      const start = history[0]?.at || context.start;
      if (!event.sure && ((start && written.at >= start) || !canWriteCard(store, written.actor))) continue;
      event.overwritten = !event.sure;
    }
    events.push(event);
  }
  for (const row of context.imports) {
    const price = history.find(change => change.at > row.after && change.at <= row.at)?.next ?? (row.same.includes(itemId) ? priceAt(row.at) : 0);
    if (price > 0) events.push({ kind: "manual", id: "", trace: row.id, at: row.at, price });
  }
  for (const row of store.all("SELECT id, created_at AS at, payload_json AS payload FROM audit_events WHERE entity_id = ? AND type = 'stock.item.updated' ORDER BY rowid", itemId)) {
    const { unitPrice, previous = {}, priceReview } = parse(row.payload);
    // Yanlış Alış Fiyatı penceresinde onaylanan fiyat (priceReview) elle yazılmış değildir: duran belgelerin fiyatıdır, sırada onlar durur.
    if (!priceReview && !samePrice(unitPrice, previous.unitPrice)) events.push({ kind: "manual", id: "", trace: row.id, at: row.at, price: price4(unitPrice) });
  }
  const late = cut.late[itemId];
  if (late) events.push({ kind: "document", id: "", at: late.at, price: price4(late.price), day: cut.K, late: true });
  events.sort(byTime);
  if (cut.K) {
    const base = cut.prices[itemId] ?? history.find(row => localDayOf(row.at) > cut.K)?.old ?? card;
    return { events: writtenEdits(events.filter(event => localDayOf(event.at) > cut.K), price4(base)), base: price4(base) };
  }
  // Fiyat geçmişi tutulmadan önceki belgeler (göç 61 öncesi): fiyatı tabanda durmayan belgenin üstüne sonradan yazılmıştır; hangi sırayla olduğu bilinmez, taban onlardan sonradır.
  const first = history[0];
  const start = first?.old ?? card;
  const known = event => event.at >= first?.at || samePrice(event.price, start) || (event.kind === "document" && !event.overwritten && (event.edited || (first && samePrice(event.price, first.next))));
  return { events: writtenEdits(events.filter(known), start), older: events.filter(event => !known(event)), base: start };
}

/**
 * Kartın duran belgelere göre fiyatı: { price, id, kind } ya da null (önceki fiyat bilinmiyor; kart olduğu gibi kalır). until: bu günün sonuna kadar yazılanlar. fallen: çağıranın bildiği düşen
 * belgeler ([{ id, at, price }]).
 */
function writtenPrice(store, itemId, context, { until = "", fallen = [] } = {}) {
  const inside = event => !until || localDayOf(event.at) <= until;
  const { events, older, base } = timelineOf(store, itemId, context);
  const last = events.findLast(inside);
  if (last) return last;
  // Taban, geçmiş tutulmadan önce yazılıp düşmüş bir belgenin fiyatıysa ondan önceki belgeler okunur; onlar da yoksa doğrusu bilinmez. Geçmiş tutulurken yazılıp satır bırakmayan belge kartı değiştirmemiştir.
  const logged = row => Boolean(row.id && store.get("SELECT 1 AS found FROM audit_events WHERE entity_id = ? AND type IN ('stock.in', 'invoice.issued', 'invoice.created') AND instr(payload_json, '\"cardPrice\":') > 0", row.id));
  const early = older ? [...fallenOfItem(store, itemId), ...fallen.filter(row => row.at)].filter(row => (!context.start || row.at < context.start) && samePrice(row.price, base) && !logged(row)).sort(byTime) : [];
  if (early.length) {
    const before = older.findLast(inside);
    // Aradaki eski Excel yüklemesi yazdığı fiyatları izde bırakmamıştır: taban ondan gelmiş olabilir, geçerli sayılır.
    if (!before || !context.imports.some(row => row.updated > 0 && row.at > before.at && row.at < early.at(-1).at)) return before || null;
  }
  return { price: base, id: "", kind: "base" };
}

const trashedLines = row => {
  const { invoice = {}, lines = [], wasStatus = "" } = parse(row.payload);
  return invoice.kind === "purchase" && wasStatus !== "draft" ? lines.filter(line => line.goods && line.qty > 0 && line.net > 0).map(line => ({ id: invoice.id, itemId: line.item_id, at: invoice.issued_at || "", price: linePrice(line.net, invoice.rate, line.qty) })) : [];
};
const CANCELLED_LINES = `SELECT i.id, l.item_id AS itemId, l.net, l.qty, i.rate, i.issued_at AS at FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id
  WHERE i.status = 'cancelled' AND i.kind = 'purchase' AND l.goods = 1 AND l.item_id <> '' AND l.qty > 0 AND l.net > 0`;
// 2.5.8: Silinenler'den bütün etkileriyle dönen fatura düşmüş belge değildir.
const standing = (store, id) => Boolean(id && store.get("SELECT 1 AS found FROM invoices WHERE id = ? AND status = 'issued'", id));
const cancelledLine = line => ({ id: line.id, itemId: line.itemId, at: line.at || "", price: linePrice(line.net, line.rate, line.qty) });

// Ürünün iptal edilen / silinen belgeleri.
function fallenOfItem(store, itemId) {
  const out = all(store, `${CANCELLED_LINES} AND l.item_id = ?`, itemId).map(cancelledLine);
  if (has(store, "trash")) for (const row of all(store, "SELECT kind, payload_json AS payload FROM trash WHERE kind IN ('invoice', 'stock-move') AND instr(payload_json, ?) > 0", itemId)) {
    if (row.kind === "invoice") out.push(...trashedLines(row).filter(line => line.itemId === itemId && !standing(store, line.id)));
    else {
      const move = parse(row.payload);
      if (move.itemId === itemId && move.kind === "in" && !move.reason) out.push({ id: move.id, itemId, at: move.createdAt || "", price: price4(move.unitPrice) });
    }
  }
  return out;
}
/** Duran belgesi kalmamış fiyatlar: iptal edilen ve silinen alışlar, silinen ya da düzeltilen girişler, Düzenle ile değişen kalemler. Dönüş: Map(ürün → [{ id, at, price }]). */
export function fallenOf(store) {
  const out = new Map();
  const add = ({ id = "", itemId, at, price }) => {
    if (!itemId || !(price > 0)) return;
    if (!out.has(itemId)) out.set(itemId, []);
    out.get(itemId).push({ id, at: String(at || ""), price: price4(price) });
  };
  if (has(store, "invoices")) for (const line of all(store, CANCELLED_LINES)) add(cancelledLine(line));
  for (const row of all(store, "SELECT entity_id AS id, type, payload_json AS payload FROM audit_events WHERE type IN ('stock.move.deleted', 'stock.move.updated', 'invoice.deleted', 'invoice.edited')")) {
    const payload = parse(row.payload);
    if (row.type === "invoice.deleted" && standing(store, row.id)) continue;
    if (row.type.startsWith("invoice.")) for (const line of payload.stockPrices?.fallen || []) add({ ...line, id: row.id });
    else {
      const before = row.type === "stock.move.deleted" ? payload : payload.previous || {};
      if (before.kind !== "in" || before.reason || (row.type === "stock.move.updated" && !payload.reason && samePrice(before.unitPrice, payload.unitPrice))) continue;
      add({ id: row.id, itemId: payload.itemId, at: before.createdAt, price: Number(before.unitPrice) });
    }
  }
  // 2.5.7'den önce silinen faturanın kalemleri yalnız Silinenler'dedir.
  if (has(store, "trash")) for (const row of all(store, "SELECT payload_json AS payload FROM trash WHERE kind = 'invoice'")) trashedLines(row).filter(line => !standing(store, line.id)).forEach(add);
  return out;
}

/**
 * Kart işlemin izinden SONRA yenileniyorsa yenilemenin anı: o izin anı. Kendi anıyla yazılsa sıradaki izin penceresine düşer; o iz bir Excel yüklemesiyse fiyat onun sanılırdı (importsOf).
 */
export const lastTraceAt = store => store.get("SELECT created_at AS at FROM audit_events ORDER BY rowid DESC LIMIT 1")?.at || "";
/**
 * Belgesi düşen ürünlerin kartları (fallen: [{ itemId, price, id, at }]; belgenin kimliği ve yazıldığı an): kart hâlâ düşen fiyatlardan birini taşıyorsa duran belgelere göre yeniden yazılır, değilse dokunulmaz.
 * Belgenin etkisi geri alındıktan SONRA çağrılır.
 */
export function refreshCardPrices(store, fallen, now) {
  let context = null;
  for (const itemId of new Set(fallen.map(row => row.itemId))) {
    const card = Number(store.get("SELECT unit_price AS price FROM stock_items WHERE id = ?", itemId)?.price) || 0;
    const rows = fallen.filter(row => row.itemId === itemId);
    if (!rows.some(row => row.price > 0 && samePrice(row.price, card))) continue;
    const written = writtenPrice(store, itemId, (context ||= contextOf(store)), { fallen: rows });
    if (written && !samePrice(written.price, card)) setCard(store, itemId, written.price, now);
  }
}
// updated_at fiyat geçmişini (göç 61 tetikleyicisi) ve kartın iyimser kilidini yürütür.
const setCard = (store, itemId, price, now) => store.run("UPDATE stock_items SET unit_price = ?, updated_at = ? WHERE id = ?", price, now, itemId);
/** Silinenler'den dönen ya da iadeden yeniden alışa çevrilen giriş: karta en son yazan yine oysa fiyatı karta döner. */
export function restoreCardPrice(store, itemId, moveId, now) {
  const written = writtenPrice(store, itemId, contextOf(store));
  if (written?.id !== moveId) return;
  const card = store.get("SELECT unit_price AS price FROM stock_items WHERE id = ?", itemId)?.price;
  if (!samePrice(written.price, card)) setCard(store, itemId, written.price, now);
}
/**
 * Alış faturasının ürünlerinden (prices: invoicePricesOf) o fiyatla daha yeni bir günde yeniden alınmış olanlar: Set(ürün). Düzenle bunların kartına yazmaz. Faturanın etkisi geri alınmadan ÖNCE
 * çağrılır; day: faturanın düzeltmeden sonraki günü.
 */
export function reboughtItems(store, invoiceId, prices, day) {
  const context = prices.length ? contextOf(store) : null;
  return new Set(prices.filter(({ itemId, price }) => rebought(timelineOf(store, itemId, context).events, invoiceId, price, "9999", day)).map(row => row.itemId));
}
/**
 * Günü değişen belgeyle "en son alış" da değişebilir (S-258-25 = A). Kartı bugünkü sıranın fiyatını taşıyan ürünler: [{ itemId, price }] — düzeltmeden ÖNCE okunur, düzeltmeden sonra
 * refreshCardPrices'a verilir. Kartın fiyatı sıradan açıklanamıyorsa (eski sürümde izsiz düzeltilmiş belge) ürün listeye girmez, kart olduğu gibi kalır.
 */
export function settledPrices(store, itemIds) {
  const context = itemIds.length ? contextOf(store) : null;
  return itemIds.flatMap(itemId => {
    const price = price4(store.get("SELECT unit_price AS price FROM stock_items WHERE id = ?", itemId)?.price);
    return samePrice(writtenPrice(store, itemId, context)?.price, price) ? [{ itemId, price }] : [];
  });
}
/** Devirden (kesim gününden) sonra karta yazılanlar, sırayla: [{ kind: "document" | "manual", price, trace, late }] (trace: elle ve Excel'de izin kimliği; late: devirle budanan belge). */
export const newYearPrices = (store, itemId) => timelineOf(store, itemId, contextOf(store)).events;
/** Yeni yılda karta yazılan hiçbir fiyat durmuyorsa kartın fiyatı, kesim gününün (düzeltilmiş) fiyatı: Map(ürün → fiyat). */
export function cutBasesOf(store, itemIds) {
  const context = contextOf(store);
  return new Map(itemIds.map(id => [id, timelineOf(store, id, context).base]));
}
/**
 * late: devrin budayacağı (tarihi K ve öncesi) belgelerden kartı K'den SONRA yazanlar, ürün başına sonuncusu: { ürün: { at, price } } — belge gidince yeni yılın kartı ondan okunamaz (DEVIR_PRICES_KEY).
 * firstAt (yalnız Devri Yenile): devrin ilk yazıldığı an. Kaynağa ondan sonra yazılan, düzeltme oturumlarınındır; yeni yılın sırasına girmez: session { ürün: oturumların son fiyatı }.
 */
export function latePricesOf(store, K, firstAt = "") {
  const out = { late: {}, session: {} };
  if (!["stock_moves", "invoices", "audit_events"].every(table => has(store, table))) return out;
  const context = contextOf(store);
  const since = dayAfterOf(K);
  const items = all(
    store,
    `SELECT DISTINCT m.item_id AS id FROM stock_moves m LEFT JOIN invoices i ON i.id = m.invoice_id
      WHERE m.kind = 'in' AND m.reason = '' AND MIN(m.date, COALESCE(i.issue_date, m.date)) <= ? AND MAX(m.created_at, COALESCE(m.updated_at, ''), COALESCE(i.issued_at, '')) >= ?`, K, since,
  ).map(row => row.id);
  if (firstAt && context.history) for (const row of all(store, "SELECT DISTINCT item_id AS id FROM stock_price_history WHERE changed_at > ?", firstAt)) items.push(row.id);
  for (const itemId of new Set([...items, ...Object.keys(context.cut.late)])) {
    const { events } = timelineOf(store, itemId, context);
    const own = firstAt ? events.findLast(event => event.at > firstAt) : null;
    if (own) out.session[itemId] = own.price;
    // Ondan sonra elle ya da Excel'den fiyat yazıldıysa belge kartta bir daha görünmez.
    const last = events.findLast(event => (!firstAt || event.at <= firstAt) && (event.kind === "manual" || event.late || event.day <= K));
    if (last?.kind !== "document") continue;
    // Aralık girişi, ama kartı Ocak'ta yazdı (silinmiş ya da iadeye çevrilmişken geri geldi, fiyatı sonradan yazıldı): yeni yılın her alışından önce sayılır.
    if (localDayOf(last.at) > K) out.late[itemId] = { at: last.at, price: last.price };
    else if (context.history && store.get("SELECT 1 AS found FROM stock_price_history WHERE item_id = ? AND changed_at >= ? AND ABS(new_price - ?) < 0.00005", itemId, since, last.price)) out.late[itemId] = { at: since, price: last.price };
  }
  return out;
}
/**
 * 2.5.7'den önce yapılmış devir DEVIR_PRICES_KEY'i yazmamıştır: Ocak'ta girilen Aralık belgesinin fiyatı yalnız arşivden okunur. Açılışta bir kez tamamlanır (server/app.mjs); arşiv okunamazsa sonraki
 * açılışta yeniden denenir. archives: archiveYearsOf. Dönüş: yazıldı mı.
 */
export function recoverDevirPrices(store, archives, at) {
  const K = devirBaseOf(settingOf(store, DEVIR_YEARS_KEY));
  if (!K || devirPricesOf(store).K >= K) return false;
  const file = archives.find(entry => entry.cutoff === K)?.file;
  const firstAt = devirYearsOfSetting(settingOf(store, DEVIR_YEARS_KEY)).find(row => row.cutoff === K)?.first || "";
  const found = file ? withArchiveDb(file, db => latePricesOf(db, K, firstAt)) : null;
  if (!found) return false;
  writeDevirPrices(store, K, found.session, at, { late: found.late });
  return true;
}

const lastImportAt = store => store.get("SELECT MAX(created_at) AS at FROM audit_events WHERE entity_id = 'import' AND type = 'stock.imported' AND json_extract(payload_json, '$.updated') > 0")?.at || "";
/**
 * 2.5.8 (S-258-14 = A, ET-64): 2.5.7'den önce iptal edilen / silinen / düzeltilen yanlış alışın fiyatını hâlâ taşıyan kartlar. Yalnız okur; fiyatı yönetici onaylar (routes/stock.mjs price-review).
 * Devredilmiş dosyada belge son arşivdedir; arşiv okunamazsa doğru fiyat bilinmez, liste boştur. Yanlış alıştan SONRA Excel yüklendiyse ürün atlanır: karttakiyle aynı gelen fiyat izde yazmaz, kartı
 * Excel de onaylamış olabilir. kept: "olduğu gibi kalsın" denen kartlar { ürün: fiyat }. Dönüş: [{ id, name, card, price, opening }] (opening: yeni yılın açılışı da yanlış fiyatla yazılmış).
 */
export function staleCardPrices(store, archives = [], kept = {}) {
  const context = contextOf(store);
  const { K } = context.cut;
  const fallen = fallenOf(store);
  let imported = lastImportAt(store);
  let archive = null;
  if (K) {
    const file = archives.find(entry => entry.cutoff === K)?.file;
    archive = file ? withArchiveDb(file, db => {
      const known = devirPricesOf(db).K === K; // 2.5.7 ve sonrasının devri doğru fiyatı yeni yıla da yazmıştır
      return { fallen: fallenOf(db), imported: lastImportAt(db), prices: known ? null : Object.fromEntries(correctedPricesAt(db, K)) };
    }) : null;
    if (!archive) return [];
    for (const [itemId, rows] of archive.fallen) fallen.set(itemId, [...(fallen.get(itemId) || []), ...rows]);
    if (archive.imported > imported) imported = archive.imported;
    if (archive.prices) context.cut = { ...context.cut, prices: { ...archive.prices, ...context.cut.prices } };
  }
  const out = [];
  for (const [id, rows] of fallen) {
    const item = store.get("SELECT name, unit_price AS card FROM stock_items WHERE id = ? AND deleted_at IS NULL", id);
    const same = item && !(id in kept && samePrice(kept[id], item.card)) ? rows.filter(row => samePrice(row.price, item.card)) : [];
    if (!same.length || same.some(row => row.at < imported)) continue;
    const written = writtenPrice(store, id, context, { fallen: rows });
    if (!written || samePrice(written.price, item.card)) continue;
    const opening = Boolean(archive?.prices) && Boolean(store.get("SELECT 1 AS found FROM stock_moves WHERE item_id = ? AND devir_run <> '' AND ABS(unit_price - ?) < 0.00005", id, item.card));
    out.push({ id, name: item.name, card: price4(item.card), price: written.price, opening });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, "tr"));
}

// K gününden sonraki ilk an (yerel gece yarısı), izlerin saat biçiminde.
function dayAfterOf(K) {
  const day = new Date(`${K}T00:00:00`);
  day.setDate(day.getDate() + 1);
  return Number.isFinite(day.getTime()) ? day.toISOString() : "9999";
}
// Kesim gününden sonra değişen fiyatların o günkü değeri (fiyat geçmişi; S-D4B1-1 = A). Ürün başına yalnız K'den sonraki İLK satır okunur: her gün Excel yüklenen dosyada geçmiş yüz binlerce satırdır.
function historyPricesAt(store, K) {
  const out = new Map();
  for (const row of all(
    store,
    `SELECT h.item_id AS itemId, h.old_price AS oldPrice FROM stock_items i JOIN stock_price_history h
      ON h.id = (SELECT f.id FROM stock_price_history f WHERE f.item_id = i.id AND f.changed_at >= ? ORDER BY f.changed_at, f.id LIMIT 1)`, dayAfterOf(K),
  )) out.set(row.itemId, Number(row.oldPrice) || 0);
  return out;
}
// K'den SONRA Silinenler'den dönen girişler (S-258-26 = A: hiç silinmemiş sayılır): Set(hareket).
const restoredAfter = (store, K) => new Set(all(store, "SELECT entity_id AS id FROM audit_events WHERE type = 'stock.move.restored' AND created_at >= ?", dayAfterOf(K)).map(row => row.id));
/** O günkü fiyatı düşmüş bir belgeden gelen ya da o gün silinmiş olup sonradan geri gelen girişe ait olan ürünler: Map(ürün → duran belgelere göre o günün fiyatı). */
export function correctedPricesAt(store, K, prices = historyPricesAt(store, K)) {
  const out = new Map();
  const fallen = fallenOf(store);
  const context = fallen.size ? contextOf(store) : null;
  const restored = fallen.size ? restoredAfter(store, K) : null;
  const saved = devirPricesOf(store);
  for (const [itemId, rows] of fallen) {
    const item = store.get("SELECT unit_price AS price FROM stock_items WHERE id = ?", itemId);
    if (!item) continue;
    const price = prices.has(itemId) ? prices.get(itemId) : Number(item.price) || 0;
    const gone = rows.some(row => localDayOf(row.at) <= K && samePrice(row.price, price));
    if (!gone && !rows.some(row => restored.has(row.id))) continue;
    const written = writtenPrice(store, itemId, context, { until: K, fallen: rows });
    if (written && !samePrice(written.price, price) && (gone || restored.has(written.id))) out.set(itemId, written.price);
  }
  if (saved.K === K) for (const [itemId, price] of Object.entries(saved.prices)) out.set(itemId, price);
  return out;
}
/**
 * Map(ürün → K günü sonundaki kart fiyatı) — yalnız bugünkü karttan ayrılabilecek ürünler: K'den sonra fiyatı değişmiş ya da o günkü fiyatı düşmüş bir belgeden gelmiş olanlar.
 * S-255-28 = A (KULLANICI, 24.12.2026): K günü kartında HİÇ fiyat olmayan ürün, K'ye kadar tarihli son FİYATLI girişinin fiyatıyla devredilir (kart ya da giriş Ocak'ta girilmiş, tarihi Aralık);
 * fiyatlı girişi de yoksa 0 kalır. Kartında fiyat yazan ürün değişmez (S-D4B1-1). Yalnız değeri KARTTAN gelen üründe: yıl içi açılışı ya da önceki yıldan kalan miktarı olan ürünün değeri
 * ağırlıklı ortalamadır (stock-valuation valueOf); fiyatsız açılmış stok 2.5.4'teki gibi 0 ile devredilir, arşivin kartı da değişmez.
 */
export function cutPricesOf(store, K) {
  if (!has(store, "stock_price_history") || !has(store, "audit_events") || !has(store, "settings")) return new Map();
  const out = historyPricesAt(store, K);
  for (const [itemId, price] of correctedPricesAt(store, K, out)) out.set(itemId, price);
  const bare = store.all("SELECT id FROM stock_items WHERE COALESCE(unit_price, 0) = 0").map(row => row.id).filter(id => !out.has(id));
  for (const [id, price] of out) if (!(price > 0)) bare.push(id);
  if (!bare.length) return out;
  const yearStart = `${K.slice(0, 4)}-01-01`;
  const price = "CASE WHEN COALESCE(m.invoice_id, '') <> '' THEN m.amount / m.qty ELSE m.unit_price END";
  for (const row of all(
    store,
    `SELECT m.item_id AS itemId, ${price} AS price FROM json_each(?1) j CROSS JOIN stock_moves m ON m.item_id = j.value
      WHERE m.kind = 'in' AND m.reason = '' AND m.date <= ?2 AND m.qty > 0 AND ${price} > 0
        AND NOT EXISTS (SELECT 1 FROM stock_moves o WHERE o.item_id = m.item_id AND o.is_opening = 1 AND o.date BETWEEN ?3 AND ?2)
        AND (SELECT COALESCE(SUM(CASE o.kind WHEN 'in' THEN o.qty ELSE -o.qty END), 0) FROM stock_moves o WHERE o.item_id = m.item_id AND o.date < ?3) <= 0
      ORDER BY m.date, m.rowid`, JSON.stringify(bare), K, yearStart,
  )) out.set(row.itemId, Math.round(row.price * 10000) / 10000);
  return out;
}
/**
 * Dönem Kilidi'nin saklayacağı kart fiyatları (S-256-2 = A): Map(ürün → fiyat); listede olmayan ürün bugünkü kartıyla. Kilit gününden SONRA elle ya da Excel'den yazılmış fiyat varsa o, yoksa kilit
 * gününün fiyatı: yeni yılın alışı eski yılın stok değerini değiştirmez, "yanlış fiyatı elle düzelt, sonra kilitle" yolu açık kalır. Devrin kestiği günde (arşiv ve yeni yıl dosyası) devrin fiyatı.
 */
export function lockPricesOf(store, K) {
  const out = cutPricesOf(store, K);
  if (!has(store, "audit_events") || !has(store, "settings")) return out;
  const context = contextOf(store);
  if (context.cut.K === K) {
    // Devrin yazdığı 0 da fiyattır: fiyatı silinip kilitlenmiş kart arşivde eski girişinin fiyatını almaz (açılışı 0'dır).
    for (const [itemId, price] of Object.entries(context.cut.prices)) out.set(itemId, price);
    return out;
  }
  const since = dayAfterOf(K);
  const manual = all(store, "SELECT entity_id AS itemId, created_at AS at, payload_json AS payload FROM audit_events WHERE created_at >= ? AND type = 'stock.item.updated' ORDER BY rowid", since)
    .map(row => ({ itemId: row.itemId, at: row.at, ...parse(row.payload) }))
    .filter(row => !row.priceReview && !samePrice(row.unitPrice, row.previous?.unitPrice))
    .map(row => ({ itemId: row.itemId, at: row.at, price: price4(row.unitPrice) }));
  const imports = context.history ? context.imports.filter(item => item.at >= since) : [];
  // Yüklemelerin yazdığı fiyat ürün başına yalnız SONUNCUSU: geçmiş sondan geriye, ilk yükleme satırına kadar okunur (süre yükleme sayısıyla büyümez).
  if (imports.length) for (const { id } of all(store, "SELECT id FROM stock_items")) {
    for (const change of leanRows(store, "SELECT new_price AS price, changed_at AS at FROM stock_price_history WHERE item_id = ? AND changed_at > ? ORDER BY changed_at DESC, id DESC", [id, imports[0].after])) {
      const row = importAt(imports, change.at);
      if (!row) continue;
      manual.push({ itemId: id, at: row.at, price: price4(change.price) });
      break;
    }
  }
  for (const row of imports) {
    for (const itemId of row.same) {
      const price = store.get("SELECT new_price AS price FROM stock_price_history WHERE item_id = ? AND changed_at <= ? ORDER BY changed_at DESC, id DESC LIMIT 1", itemId, row.at) || store.get("SELECT old_price AS price FROM stock_price_history WHERE item_id = ? ORDER BY changed_at, id LIMIT 1", itemId);
      if (price) manual.push({ itemId, at: row.at, price: price4(price.price) });
    }
  }
  for (const row of manual.sort(byTime)) if (localDayOf(row.at) > K) out.set(row.itemId, row.price);
  return out;
}
