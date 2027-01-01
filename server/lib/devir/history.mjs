// 2.5.5 para-1 — DEVRİN BORÇ SIRASI GEÇMİŞİ (göç 69, devir_history). S-KD3-3 = a (KULLANICI): devirli dosyanın borç sırası devredilmemiş dosyanınkiyle AYNIDIR.
// Devir yeni yıla özet satırlar yazar; paranın günü, sırası, hangi taksite yazıldığı ve kapanmış belgeler o satırlarda yoktur. Devir bu yüzden her carinin eski yıl hareketlerini (borç sırasının girdisi)
// kısa biçimde saklar; yeni yılda gereken caride (historyNeeds) sıra bu geçmişle, AYNI kuyruk koduyla hesaplanır ve sonuç devrin satır kimliklerine çevrilir (translateDevir). Geçmişi bilen TEK yer burasıdır.
// Geçmiş yalnız ektir: bakiye, defter ve devrin yazdığı satırlar ondan okunmaz. Geçmişi olmayan (2.5.4 ve öncesiyle devredilmiş) dosyada hiçbir sayı değişmez.
// data = işaret (`+` her zaman okunur, `-` yalnız olay olursa) + biçim sürümü (1 rakam) + kısa JSON (summary: kartların K'deki kapanışları) + "|" + geçmiş (dizi JSON → deflate → base64). Ad, telefon,
// açıklama YAZILMAZ (KVKK): yalnız kimlik, belge no, gün, tutar, tür, bağ, taksit.
import { deflateSync, inflateSync } from "node:zlib";
import { HttpError } from "../http.mjs";
import { roundMoney } from "../money.mjs";
import { doubtfulPieceOf, movementDayOf } from "./doubtful-piece.mjs";

const VERSION = "1";
const cents = value => Math.round((Number(value) || 0) * 100);
const isDevirId = id => String(id || "").startsWith("devir-");
const isDevirLine = line => isDevirId(line.id) || String(line.id).startsWith("plan-entry:devir-");
const KALEM = /^devir-\d{4}-kalem-(?:inv|line):(.+)$/;
const NET_ROW = /^devir-\d{4}-cari-.+-(?:borc-toplami|alacak-toplami|devir-bakiyesi)$/;

/** Devrin özet satırı mı (Borç Toplamı, Alacak Toplamı, Devir Bakiyesi): kapanmış hareketlerin toplamıdır, açık kalem değildir. */
export const isSummaryRow = id => NET_ROW.test(String(id || ""));

/** Taksit kapanışının türleri (summary dizisinin sırası): tahsilat, iade, Alacak Yaz, alış, kapatanı olmayan (para dışı) eksik — sonuncusu hiçbir göstergede sayılmaz, devredilmemiş dosyadaki gibi. */
export const CLOSURE_KINDS = Object.freeze(["tahsilat", "iade", "alacak", "alis", "eksik"]);

// ---------- Biçim ----------
const ORIGINS = ["account", "stock", "cheque", "invoice", "pos-fee", "doubtful", "plan"];
const KINDS = ["debt", "credit", "in", "out", "plan-in", "plan-out", "plan-close"];
const METHODS = ["", "cash", "bank", "card"];
const EVENTS = ["", "receive", "issue", "endorse", "bounce"];
const DOC_KINDS = ["sale", "purchase", "sale_return", "purchase_return", "smm"];
const STATUSES = ["issued", "cancelled"];
const EXTRAS = ["coverCuts", "editCuts", "lockMark", "heldCuts", "keptCovers", "keptSplits", "ownCuts", "coverFreed", "deducted"];
// Listede olmayan değer metin olarak yazılır (biçim, yeni bir tür eklendiğinde onu kaybetmez).
const code = (list, value) => (list.includes(value) ? list.indexOf(value) : String(value ?? ""));
const uncode = (list, value) => (typeof value === "number" ? list[value] : value);
const DAY = 86_400_000;
const packDay = day => (/^\d{4}-\d{2}-\d{2}$/.test(day || "") ? Date.parse(`${day}T00:00:00Z`) / DAY : day || 0);
const unpackDay = value => (typeof value === "number" ? (value ? new Date(value * DAY).toISOString().slice(0, 10) : "") : value);
const packAt = at => {
  const ms = Date.parse(at || "");
  return Number.isFinite(ms) && new Date(ms).toISOString() === at ? ms : at || 0;
};
const unpackAt = value => (typeof value === "number" ? (value ? new Date(value).toISOString() : "") : value);
// Tutar kuruş; kuruşa inmeyen eski veri (kuruş altı) olduğu gibi metinle.
const packMoney = value => (roundMoney(value) === value ? cents(value) : String(value));
const unpackMoney = value => (typeof value === "number" ? roundMoney(value / 100) : Number(value));
const trimmed = row => {
  let end = row.length;
  while (end > 1 && (row[end - 1] === 0 || row[end - 1] === "")) end -= 1;
  return row.slice(0, end);
};

const packLine = (line, { links, chequeEvents, indexOf, reversals, dueDates, promises, linkTimes, linkMoments }) => {
  const plan = line.origin === "plan";
  const reversed = reversals.get(line.id);
  return trimmed([
    line.id, code(ORIGINS, line.origin), code(KINDS, line.kind), packDay(line.date), packAt(line.at),
    line.debit ? packMoney(line.debit) : line.credit ? (typeof packMoney(line.credit) === "number" ? -packMoney(line.credit) : `-${line.credit}`) : 0,
    (plan ? line.planId : line.sourceId) || 0, plan ? (line.opening ? 1 : 0) : line.stockReason || (line.debtFirst ? 1 : 0), (plan ? line.itemId : line.refundOf) || 0, code(METHODS, line.method || ""),
    links.get(line.id) || 0, code(EVENTS, chequeEvents.get(line.id) || ""), reversed !== undefined && indexOf.has(reversed) ? indexOf.get(reversed) + 1 : 0,
    packDay(dueDates.get(line.id)), packDay(promises.get(line.id)), packAt(linkTimes.get(line.id)), packAt(linkMoments.get(line.id)),
  ]);
};
const LABELS = Object.freeze({ debt: "Borç", credit: "Alacak", in: "Tahsilat", out: "Ödeme", "plan-in": "Taksit Tahsilatı", "plan-out": "Taksit İadesi", "plan-close": "Kart kapatıldı" });
const labelOf = (origin, kind) => (origin === "cheque" ? "Çek / Senet" : origin === "invoice" && (kind === "debt" || kind === "credit") ? "Fatura" : origin === "doubtful" ? "Değersiz Alacak" : LABELS[kind] || "");
const unpackLine = row => {
  const [id, originCode, kindCode, day, at, minor, source, extra, target, method] = row;
  const origin = uncode(ORIGINS, originCode);
  const kind = uncode(KINDS, kindCode);
  const amount = unpackMoney(minor || 0);
  const base = { id, origin, kind, date: unpackDay(day || 0), at: unpackAt(at || 0), label: labelOf(origin, kind), note: "", debit: amount > 0 ? amount : 0, credit: amount < 0 ? -amount : 0 };
  if (origin === "plan") return { ...base, planId: source || "", ...(kind === "plan-close" ? {} : { opening: Boolean(extra), itemId: target || "" }) };
  return { ...base, sourceId: source || "", method: uncode(METHODS, method || 0), ...(origin === "stock" ? { stockReason: extra || "" } : extra === 1 ? { debtFirst: true } : {}), ...(target ? { refundOf: target } : {}) };
};
const packInvoice = (invoice, number) => {
  const extras = {};
  for (const [index, name] of EXTRAS.entries()) if (invoice[name] !== null && invoice[name] !== undefined) extras[index] = invoice[name];
  return trimmed([invoice.id, code(DOC_KINDS, invoice.kind), code(STATUSES, invoice.status), packMoney(Number(invoice.payable) || 0), packAt(invoice.issuedAt), invoice.originalId || 0, packDay(invoice.dueDate), invoice.planId || 0, number || 0, Object.keys(extras).length ? extras : 0]);
};
const unpackInvoice = row => {
  const [id, kind, status, payable, issuedAt, originalId, dueDate, planId, number, extras] = row;
  const invoice = { id, kind: uncode(DOC_KINDS, kind), status: uncode(STATUSES, status || 0), payable: unpackMoney(payable || 0), originalId: originalId || "", dueDate: unpackDay(dueDate || 0), planId: planId || "", issuedAt: unpackAt(issuedAt || 0) };
  for (const [index, name] of EXTRAS.entries()) invoice[name] = extras ? extras[index] ?? null : null;
  return { invoice, number: number || "" };
};

export function encodeHistory({ needed, summary, body }) {
  return `${needed ? "+" : "-"}${VERSION}${JSON.stringify(summary)}|${deflateSync(JSON.stringify(body)).toString("base64")}`;
}
/** Kısa bölüm (işaret + kapanışlar); geçmiş açılmaz. Biçim tanınmıyorsa null. */
function decodeHead(head) {
  if ((head[0] !== "+" && head[0] !== "-") || head[1] !== VERSION) return null;
  try {
    return { needed: head[0] === "+", summary: JSON.parse(head.slice(2)) };
  } catch {
    return null;
  }
}
function decodeBody(data) {
  const cut = data.indexOf("|");
  const head = cut > 0 ? decodeHead(data.slice(0, cut)) : null;
  if (!head) return null;
  try {
    const body = JSON.parse(inflateSync(Buffer.from(data.slice(cut + 1), "base64")).toString("utf8"));
    if (!Array.isArray(body.l) || !Array.isArray(body.i)) return null;
    return { ...head, body };
  } catch {
    return null;
  }
}

// ---------- Okuma ----------
// Okuma sayacı YALNIZ testler içindir (P38: olayı olmayan caride geçmiş hiç okunmaz).
export const HISTORY_READS = { count: 0 };
/** Dosyada devrin borç sırası geçmişi var mı (2.5.5'ten önce devredilmiş ve devredilmemiş dosyada yok). */
export const hasHistory = store => {
  try {
    return Boolean(store.get("SELECT 1 AS found FROM devir_history LIMIT 1"));
  } catch {
    return false; // göç öncesi kopya
  }
};
// Ayrıştırılmış geçmiş, aynı veri durumunda (total_changes · data_version) çağrılar arasında paylaşılır; işlem içinde bellek yok (lib/bank/doubtful.mjs linkedMemoOf ile aynı kural).
const MEMO = new WeakMap();
function memoOf(store) {
  if (store.inTransaction) return null;
  const key = `${store.get("SELECT total_changes() AS n").n}|${store.get("PRAGMA data_version").data_version}`;
  let memo = MEMO.get(store);
  if (!memo || memo.key !== key) {
    // Geçmişi yalnız devir yazar: devir_history değişmediyse ayrıştırılmış metin geçerlidir, yazımda yalnız satırın kendisi yeniden karşılaştırılır (readHistory).
    memo = { key, rows: memo?.rows || new Map(), batch: new Map(), needs: new Map() };
    MEMO.set(store, memo);
  }
  return memo;
}
const nameOf = (store, accountId) => {
  try {
    return String(store.get("SELECT name FROM accounts WHERE id = ?", accountId)?.name || "");
  } catch {
    return "";
  }
};
const unreadable = (store, accountId) => new HttpError(500, `Carinin devir geçmişi okunamadı (cari “${nameOf(store, accountId)}”). Yönetim › Yıl Sonu Devri'nden Devri Yenile'yi çalıştırın; sürerse destek ekibine yazın.`, { code: "devir-history-unreadable" });

/** Ayrıştırılmış gövde → { year, runId, createdAt, summary, lines, invoices, numbers, links, chequeEvents, reversals, offsets, dueDates, promises, linkTimes, linkMoments, posRefunds, posSales, aliases, writeOffs }. */
function historyOf({ year, runId, createdAt, summary, body }) {
  const { l, i, o = [], r = [], s = [], a = [], w = [] } = body;
  const history = {
    year: String(year), runId, createdAt, summary, lines: l.map(unpackLine), invoices: [], numbers: new Map(), links: new Map(), chequeEvents: new Map(), reversals: new Map(),
    dueDates: new Map(), promises: new Map(), linkTimes: new Map(), linkMoments: new Map(), posRefunds: new Map(r), posSales: new Map(s), aliases: new Map(a),
    writeOffs: new Map(w.map(([id, debts]) => [id, debts.map(([key, invoice, plan, minor, cover]) => ({ key, invoice, plan, minor, ...(cover ? { cover } : {}) }))])),
    offsets: o.map(([id, invoiceId, counterType, counterId, minor, date, createdAt]) => ({ id, invoiceId, counterType: counterType ? "entry" : "invoice", counterId, amount: unpackMoney(minor), date: unpackDay(date), note: "", createdAt: unpackAt(createdAt) })),
  };
  for (const packed of i) {
    const { invoice, number } = unpackInvoice(packed);
    history.invoices.push(invoice);
    if (number) history.numbers.set(invoice.id, number);
  }
  const put = (map, id, value) => {
    if (value) map.set(id, value);
  };
  for (const packed of l) {
    const [id, , , , , , , , , , link, event, reversed, due, promise, linkTime, linkMoment] = packed;
    put(history.links, id, link);
    put(history.chequeEvents, id, uncode(EVENTS, event || 0));
    if (reversed) history.reversals.set(id, l[reversed - 1][0]);
    put(history.dueDates, id, unpackDay(due || 0));
    put(history.promises, id, unpackDay(promise || 0));
    put(history.linkTimes, id, unpackAt(linkTime || 0));
    put(history.linkMoments, id, unpackAt(linkMoment || 0));
  }
  return history;
}
// Okunamayan satırın carileri (açık dosya başına). Bozuk satır yalnız kendi carisini etkiler: şirketin açılışı, listeler ve Devri Yenile durmaz.
const UNREADABLE = new WeakMap();
/** Geçmişi okunamayan carilerin adları (Mutabakat Testi yazar). */
export const unreadableHistories = store => [...(UNREADABLE.get(store) || [])].map(id => nameOf(store, id)).sort((a, b) => a.localeCompare(b, "tr"));
const HISTORY_COLUMNS = "account_id AS accountId, year, run_id AS runId, data, created_at AS createdAt";
function parsedHistory(store, memo, row, tolerant) {
  const { accountId } = row;
  const known = memo?.rows.get(accountId);
  if (known && known.data === row.data) return known.history;
  HISTORY_READS.count += 1;
  let history = null;
  try {
    const decoded = decodeBody(String(row.data || ""));
    if (decoded) history = historyOf({ year: row.year, runId: row.runId, createdAt: row.createdAt, summary: decoded.summary, body: decoded.body });
  } catch {
    // biçimi tutan ama içeriği bozuk satır
  }
  if (!history) {
    if (!UNREADABLE.has(store)) UNREADABLE.set(store, new Set());
    UNREADABLE.get(store).add(accountId);
    if (tolerant) return null;
    throw unreadable(store, accountId);
  }
  UNREADABLE.get(store)?.delete(accountId);
  if (memo) memo.rows.set(accountId, { data: row.data, history });
  return history;
}
/** Carinin geçmişi (historyOf) ya da null. tolerant: birçok carinin birlikte okunduğu yol — satır okunamazsa null (o cari geçmişi olmayan dosyanın yolundan okunur); tek carinin ekranında açık hata. */
export function readHistory(store, accountId, { tolerant = false } = {}) {
  const row = store.get(`SELECT ${HISTORY_COLUMNS} FROM devir_history WHERE account_id = ? ORDER BY year DESC LIMIT 1`, accountId);
  return row ? parsedHistory(store, memoOf(store), row, tolerant) : null;
}
/** Birçok carinin geçmişi (tolerant), cari başına sorgu yok: Map(cari → geçmiş ya da null). Aynı veri durumunda (memoOf) bir kez karşılaştırılmış satır yeniden okunmaz. */
export function readHistories(store, accountIds) {
  const out = new Map();
  const memo = memoOf(store);
  const ids = [];
  for (const id of new Set(accountIds)) {
    if (memo?.batch.has(id)) out.set(id, memo.batch.get(id));
    else ids.push(id);
  }
  // Satırların metni büyüktür: hepsi birden belleğe alınmaz.
  for (let at = 0; at < ids.length; at += 500) {
    for (const row of store.all(`SELECT ${HISTORY_COLUMNS} FROM devir_history WHERE account_id IN (SELECT value FROM json_each(?)) ORDER BY year`, JSON.stringify(ids.slice(at, at + 500)))) out.set(row.accountId, parsedHistory(store, memo, row, true));
  }
  if (memo) for (const id of ids) memo.batch.set(id, out.get(id) || null);
  return out;
}

// ---------- Geçen yıl taksite sayılmış çek ----------
/**
 * Yeni yılda dönen, geçen yıl taksit kartına sayılmış çekler: [{ id: cari satırı, planId, accountId, amount, date, at }]. Alış olayı ve taksit tahsilatı yeni yıl dosyasında yoktur (kartın açılış ödemesinin
 * içindedir), dönüş cariye borç yazılır; borç sırasında kartın tahsilatının geri alınmasıdır (mergeHistory). Yalnız geçmişi olan caride. Dosyada kartı sayılmış devir çeki yoksa tek sorgu.
 */
export function pastBounces(store, { accountId = null, planId = null } = {}) {
  if (!hasHistory(store)) return [];
  const scope = planId ? " AND c.plan_id = ?" : accountId ? " AND c.account_id = ?" : "";
  return store.all(`SELECT e.id, c.plan_id AS planId, e.account_id AS accountId, e.amount, e.date, e.created_at AS at FROM cheques c JOIN account_entries e ON e.source = 'cheque' AND e.source_id = c.id AND e.account_id = c.account_id AND e.kind = 'debt'
      WHERE c.plan_id <> '' AND c.direction = 'in' AND c.deleted_at IS NULL${scope} AND EXISTS (SELECT 1 FROM cheque_events d WHERE d.cheque_id = c.id AND d.kind = 'devir')
        AND EXISTS (SELECT 1 FROM devir_history h WHERE h.account_id = c.account_id) ORDER BY e.date, e.created_at`, ...(planId || accountId ? [planId || accountId] : []));
}

// ---------- Hangi caride gerekir ----------
/** Kartın taksitlerinin (kimlik, sıra, vade, tutar), toplamının ve durumunun özeti: devirden sonra değişti mi. */
export function cardPrint(total, closed, schedule = []) {
  const text = `${cents(total)}|${closed ? 1 : 0}|${schedule.map(row => `${row.id}:${row.seq || 0}:${row.dueDate}:${cents(row.amount)}`).sort().join("|")}`;
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charCodeAt(index);
    a = Math.imul(a ^ char, 2654435761);
    b = Math.imul(b ^ char, 1597334677);
  }
  return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}
/**
 * Geçmişin okunacağı cariler ve okunmayanların taksit kapanışları — toplu SQL, cari başına sorgu yok. Ölçüt (biri yeter): devirde konan işaret · devirle gelen kart değişmiş · K'deki kalanından çok ya da
 * kapanmış hedefe bağ · taksit seçilmeden kapanmış taksiti olan karta tahsilat · yeni yılda iade (faturadan ya da stoktan) · karttan ya da faturaya geri ödeme, asıl satışı eski yılda olan POS iadesi · eski yıl çekinin sonraki olayı · şüpheli kayıt · eski yıl belgesine
 * Mahsup Et · yeni Mevcut Borç kartı · geçmişinde iade olan caride ters yönde bağsız para · avansı olan caride bağsız ödeme · iadesi ya da avansı olan caride yeni belge, çek, Borç / Alacak Yaz, Yeni Borç kartı · satış ↔ alış netleşmesi.
 * Dönüş: { needed: Set, closures: Map(kart → Map(taksit → [kuruş × 4])), refs: Map(tablo|satır|alan → eski kimlik), lateRefunds: Map(iade satırı → asıl POS satışı), bounces: Map(dönen çekin cari satırı → sayıldığı kart) } ya da null (geçmiş yok).
 */
export function historyNeeds(store, accountId = null, { schedules = new Map(), all = false } = {}) {
  if (!hasHistory(store)) return null;
  const memo = all ? null : memoOf(store);
  const known = memo?.needs.get(accountId || "");
  if (known) return known;
  const args = accountId ? [accountId] : [];
  const own = column => (accountId ? ` AND ${column} = ?` : "");
  const heads = new Map();
  for (const row of store.all(`SELECT h.account_id AS id, h.year, substr(h.data, 1, instr(h.data, '|') - 1) AS head FROM devir_history h WHERE 1 = 1${own("h.account_id")} ORDER BY h.year`, ...args)) heads.set(row.id, { year: row.year, ...(decodeHead(String(row.head || "")) || { needed: true, summary: {} }) });
  const out = { needed: new Set(), closures: new Map(), refs: new Map(), lateRefunds: new Map(), bounces: new Map() };
  if (!heads.size) {
    memo?.needs.set(accountId || "", out);
    return out;
  }
  const need = id => {
    if (heads.has(id)) out.needed.add(id);
  };
  const cutoff = `${[...heads.values()].at(-1).year}-12-31`;
  // Satışı alışıyla netleşmiş caride devir satırı yalnız net açığı taşır: iki belge geçmişten ayrı okunur (S-256-1 = A).
  for (const [id, head] of heads) if (head.needed || head.summary.n || all) need(id);
  // Kapanmış belgeye yönelen bağ devirde boşaltıldı, asıl hedefi arşiv başvurusunda (apply.mjs 9b); iade başvuruyu her durumda taşır.
  for (const row of store.all("SELECT src_table AS tbl, src_id AS id, field, archive_id AS target FROM archive_refs WHERE archive_id <> '' AND src_table IN ('account_entries', 'cheque_events', 'invoice_offsets', 'invoices')")) out.refs.set(`${row.tbl}|${row.id}|${row.field}`, row.target);
  // Şüpheli kayıt (kapanmış kayıt devirde budanır: satır varsa kayıt K'de açıktı ya da sonra açıldı).
  for (const row of store.all(`SELECT DISTINCT account_id AS id FROM doubtful_receivables WHERE account_id <> ''${own("account_id")}`, ...args)) need(row.id);
  // 31.12'de avansı olan cari (net satırı alacaklı): bağsız ödeme önce eski avansı kapatır; net satır devrin gününü taşıdığından sırası oradan okunamaz.
  let carried = null;
  const carriedOf = id => (carried ||= new Map(store.all(`SELECT account_id AS id, SUM(CASE kind WHEN 'credit' THEN -amount ELSE amount END) AS net FROM account_entries WHERE devir_run <> '' AND id LIKE 'devir-____-cari-%'${own("account_id")} GROUP BY account_id`, ...args).map(row => [row.id, cents(row.net)]))).get(id) || 0;
  const hasAdvance = id => carriedOf(id) < 0;
  // Cari satırları: devir kalemine bağ (toplamı kalemi aşıyorsa), geri ödenen iade / faturaya geri ödeme, ters yönde bağsız para.
  for (const row of store.all(`SELECT e.account_id AS id, SUM(e.amount) AS amount, MAX(t.amount) AS room, MAX(e.kind = 'out' AND t.kind = 'debt' OR e.kind = 'in' AND t.kind = 'credit') AS back
      FROM account_entries e JOIN account_entries t ON t.id = e.invoice_id WHERE e.invoice_id LIKE 'devir-%'${own("e.account_id")} GROUP BY e.account_id, e.invoice_id`, ...args)) if (row.back || cents(row.amount) > cents(row.room)) need(row.id);
  for (const row of store.all(`SELECT id, account_id AS accountId, kind, source, refund_of AS refundOf, invoice_id AS invoiceId FROM account_entries WHERE date > ? AND devir_run = '' AND kind IN ('in', 'out', 'credit', 'debt')${own("account_id")}`, cutoff, ...args)) {
    const head = heads.get(row.accountId);
    if (!head) continue;
    // İadesi ya da avansı olan caride yeni yılın belgesi, çeki, Alacak Yaz / Borç Yaz'ı: devirsiz dosyada eski kalemi kapatır (ya da artan paradan kapanır), devrin toplam satırını değil.
    if (row.kind === "credit" || row.kind === "debt") {
      if (head.summary.r || hasAdvance(row.accountId)) need(row.accountId);
      continue;
    }
    if (row.refundOf || out.refs.has(`account_entries|${row.id}|invoice_id`) || out.refs.has(`account_entries|${row.id}|refund_of`)) need(row.accountId);
    else if (row.source !== "invoice" && !row.invoiceId && ((row.kind === "out" && (head.summary.r & 1 || hasAdvance(row.accountId))) || (row.kind === "in" && head.summary.r & 2))) need(row.accountId);
  }
  // Yeni yılın iadesi (iptal edilmişi de; faturadan ya da stoktan): eski yılda bağsız verilmiş para iadenin karşılığı sayılabilir, sırası devrin toplam satırından okunamaz (2.5.8; önceden yalnız eski yıl belgesine iade).
  for (const row of store.all(`SELECT DISTINCT account_id AS id FROM invoices WHERE kind IN ('sale_return', 'purchase_return')${own("account_id")}`, ...args)) need(row.id);
  for (const row of store.all(`SELECT DISTINCT e.account_id AS id FROM account_entries e JOIN stock_moves m ON m.id = e.source_id AND m.reason IN ('return', 'preturn') WHERE e.source = 'stock' AND e.date > ?${own("e.account_id")}`, cutoff, ...args)) need(row.id);
  // Eski yıl belgesine Mahsup Et.
  for (const row of store.all(`SELECT id, account_id AS accountId, invoice_id AS a, counter_id AS b FROM invoice_offsets WHERE 1 = 1${own("account_id")}`, ...args)) if (isDevirId(row.a) || isDevirId(row.b) || !row.a || !row.b) need(row.accountId);
  // Eski yıl çekinin cariye satır yazan sonraki olayı (karşılıksız, geri alma); evrakın bağı kapanmış belgeye yöneliyorsa da.
  for (const row of store.all(`SELECT DISTINCT e.account_id AS id FROM cheque_events x JOIN cheque_events d ON d.cheque_id = x.cheque_id AND d.kind = 'devir' JOIN account_entries e ON e.source = 'cheque' AND e.source_id = x.cheque_id WHERE x.kind NOT IN ('devir', 'endorse')${own("e.account_id")}`, ...args)) need(row.id);
  if ([...out.refs.keys()].some(key => key.startsWith("cheque_events|"))) for (const row of store.all(`SELECT DISTINCT e.account_id AS id, x.id AS eventId FROM cheque_events x JOIN account_entries e ON e.source = 'cheque' AND e.source_id = x.cheque_id WHERE x.invoice_id = ''${own("e.account_id")}`, ...args)) if (out.refs.has(`cheque_events|${row.eventId}|invoice_id`)) need(row.id);
  // 2.5.7: devirden önce yazılmış yeni yıl stok iadesinin küçülttüğü kart — kart devre küçülmüş hâliyle girdi; önceki yılın parası iadenin açıkta bıraktığı borcu kapatmıştır, bu yalnız geçmişte yazar.
  for (const row of store.all(`SELECT DISTINCT e.account_id AS id FROM account_entries e JOIN audit_events a ON a.entity_id = e.source_id AND a.type = 'stock.return.cuts' WHERE e.source = 'stock' AND e.kind = 'credit' AND e.date > ?${own("e.account_id")}`, cutoff, ...args)) need(row.id);
  // S-258-7 = A: taksit indirimi olan devir kartı — indirimin eski yıldaki payı kartın kendi adıyla (İndirim) ve tahsilat sınırıyla yalnız geçmişten okunur.
  for (const row of store.all(`SELECT DISTINCT p.account_id AS id FROM plans p CROSS JOIN audit_events a ON a.entity_id = p.id AND a.type IN ('plan.discounted', 'plan.discount.carried') WHERE p.devir_run <> '' AND p.deleted_at IS NULL${own("p.account_id")}`, ...args)) need(row.id);
  for (const row of pastBounces(store, { accountId })) out.bounces.set(row.id, row.planId);
  // Kartlar: taksitler / toplam / durum değişmiş, kart silinmiş, yeni Mevcut Borç kartı; K sonrası kart hareketleri.
  const cards = new Map(store.all(`SELECT id, account_id AS accountId, total, status, devir_run AS run, covers_balance AS covers, COALESCE(NULLIF(registered_on, ''), substr(created_at, 1, 10)) AS opened FROM plans WHERE deleted_at IS NULL AND account_id <> ''${own("account_id")}`, ...args).map(row => [row.id, row]));
  const paid = new Map();
  for (const row of store.all(`SELECT e.plan_id AS planId, COALESCE(e.item_id, '') AS itemId, e.kind, SUM(e.amount) AS amount FROM plan_entries e JOIN plans p ON p.id = e.plan_id AND p.devir_run <> '' WHERE e.date > ? AND e.devir_run = ''${own("p.account_id")} GROUP BY e.plan_id, e.item_id, e.kind`, cutoff, ...args)) {
    if (!paid.has(row.planId)) paid.set(row.planId, []);
    paid.get(row.planId).push(row);
  }
  // Yeni kartın (Yeni Borç, taksitli fatura) taksitleri de yeni borçtur: iadesi ya da avansı olan caride yukarıdaki Borç Yaz ile aynı ölçüt.
  for (const card of cards.values()) if (!card.run && heads.has(card.accountId) && (card.covers || heads.get(card.accountId).summary.r || hasAdvance(card.accountId))) need(card.accountId);
  for (const [id, head] of heads) {
    let shown = 0;
    for (const [planId, [print, closures = {}, loose = 0]] of Object.entries(head.summary.k || {})) {
      const card = cards.get(planId);
      const schedule = schedules.get(planId) || [];
      if (!card || cardPrint(card.total, card.status === "closed", schedule) !== print) {
        need(id);
        continue;
      }
      // 2.5.7 (A32): taksitlere bölünmemiş kısmı olan Mevcut Borç kartında o kısım içine aldığı borçta durur; hangi borç olduğu yalnız geçmişte yazar.
      if (card.covers && cents(card.total) > schedule.reduce((sum, row) => sum + cents(row.amount), 0)) need(id);
      const map = new Map(Object.entries(closures));
      out.closures.set(planId, map);
      const closed = itemId => (map.get(itemId || "rest") || []).reduce((sum, minor) => sum + minor, 0);
      const amounts = new Map(schedule.map(row => [row.id, cents(row.amount)]));
      const room = cents(card.total) - [...map.keys()].reduce((sum, key) => sum + closed(key), 0);
      let total = 0;
      for (const row of paid.get(planId) || []) {
        total += cents(row.amount);
        // Kartta taksit seçilmeden alınmış para varsa yeni yılın HER tahsilatı onu yeniden dağıtır: havuzun bağ günü en geç tahsilatın günüdür (S-T4-1-K = A), kilit gününde bağsız paranın kapattığı taksitten
        // çıkar, bağsız para sıradaki borca gider. Taksit seçilmiş tahsilat da öyle.
        if (row.kind !== "in" || loose || (row.itemId && cents(row.amount) > (amounts.get(row.itemId) || 0) - closed(row.itemId))) need(id);
      }
      if (total > room) need(id);
      if (card.status === "active") shown += Math.max(0, room) + [...map.values()].reduce((sum, kinds) => sum + (kinds[CLOSURE_KINDS.indexOf("eksik")] || 0), 0);
    }
    // Eski sürümün devri, kartın taksitleri dışında kapanan payını özete yazmamış olabilir: kartların Kalan'ı devreden borcu aşıyorsa pay geçmişten okunur.
    if (shown > 0 && shown > Math.max(0, carriedOf(id))) need(id);
  }
  // Asıl satışı eski yılda olan POS iadesi (satış yeni yılda budanmıştır; asıl tahsilat satırı geçmişten bulunur — posSales).
  try {
    for (const row of store.all(`SELECT r.id, r.account_id AS accountId, rs.origin_id AS originId FROM pos_sales rs JOIN fin_events re ON re.id = rs.event_id AND re.src_table = 'account_entries' JOIN account_entries r ON r.id = re.src_id
        LEFT JOIN pos_sales os ON os.id = rs.origin_id WHERE rs.kind = 'refund' AND rs.status = 'active' AND rs.origin_id <> '' AND (os.id IS NULL OR os.date <= ?) AND r.kind = 'out' AND r.source = ''${own("r.account_id")}`, cutoff, ...args)) {
      out.lateRefunds.set(row.id, row.originId);
      need(row.accountId);
    }
  } catch {
    // POS tabloları yok
  }
  for (const id of out.needed) for (const planId of Object.keys(heads.get(id).summary.k || {})) out.closures.delete(planId);
  memo?.needs.set(accountId || "", out);
  return out;
}

// ---------- Birleştirme ----------
/** Yeni yılın bağ değeri (devir kalemi) → eski yıl belgesinin kimliği. */
const originalOf = (value, history) => {
  const id = sourceOf(value);
  return isDevirId(id) ? history.aliases.get(id) || id : id;
};
const pick = (map, lines) => {
  const out = new Map();
  if (map?.size) for (const line of lines) if (map.has(line.id)) out.set(line.id, map.get(line.id));
  return out;
};
const joined = (first, second) => new Map([...first, ...second]);
/**
 * Yeni yılın girdisi + geçmiş = hiç devredilmemiş dosyanın girdisi. Sonuçta tek `devir-` kimliği kalmaz; withDevir onu olduğu gibi geri verir. devir: sonucu devir kimliklerine çeviren harita (translateDevir).
 * live: withExtras'ın girdisi (süzülmemiş satırlarla); needs: historyNeeds sonucu.
 */
export function mergeHistory(live, history, needs) {
  const K = `${history.year}-12-31`;
  const rows = live.lines || [];
  const cards = new Map(rows.filter(line => line.origin === "plan" && line.kind === "plan").map(line => [line.planId, line]));
  const items = new Set([...cards.keys()].flatMap(planId => (live.schedules?.get(planId) || []).map(row => row.id)));
  const kept = rows.filter(line => (line.origin === "plan" && line.kind === "plan" ? true : !isDevirLine(line) && line.date > K));
  // Eski yıl iadelerinin karttan kestiği tutar kartın kapsamına geri eklenir (yeni yıl dosyasında o belgeler yoktur; lib/account-lines.mjs returnCuts).
  const cuts = new Map();
  for (const invoice of history.invoices) {
    if (invoice.kind !== "sale_return" || invoice.status !== "issued" || !invoice.coverCuts) continue;
    const map = typeof invoice.coverCuts === "string" ? JSON.parse(invoice.coverCuts) : invoice.coverCuts;
    for (const [planId, cut] of Object.entries(map || {})) cuts.set(planId, roundMoney((cuts.get(planId) || 0) + (Number(cut) || 0)));
  }
  // İkinci devirde boşaltılan bağın başvurusu önceki devrin kalemini gösterir: asıl belge kimliğine çevrilir.
  const refOf = (table, id, field) => originalOf(needs?.refs.get(`${table}|${id}|${field}`), history);
  const fresh = line => {
    if (line.origin === "plan" && line.kind === "plan") {
      const { devirCard, devirTotal, devirPaid, devirShare, devirDate, devirClosed, ...card } = line;
      const cut = card.covers ? cuts.get(card.planId) || 0 : 0;
      if (cut) Object.assign(card, { coverTotal: roundMoney(card.coverTotal + cut), coverGross: roundMoney(card.coverGross + cut) });
      return devirCard && !card.covers ? { ...card, debit: devirTotal } : devirCard || cut ? card : line;
    }
    // Geçen yıl taksite sayılmış çek döndü: satır kartın tahsilatının geri alınmasıdır (devredilmemiş dosyada taksit iadesi satırı — routes/cheques.mjs reverse-plan-entry).
    const card = needs?.bounces?.get(line.id);
    if (card && cards.has(card)) return { id: line.id, origin: "plan", planId: card, kind: "plan-out", opening: false, itemId: "", cheque: true, date: line.date, at: line.at, label: "Karşılıksız Çek / Senet (taksit)", note: line.note, receiptNo: null, debit: line.debit, credit: 0 };
    const refund = line.refundOf ? originalOf(line.refundOf, history) : refOf("account_entries", line.id, "refund_of");
    return refund && refund !== line.refundOf ? { ...line, refundOf: refund } : line;
  };
  const old = history.lines.filter(line => line.origin !== "plan" || cards.has(line.planId)).map(line => (line.itemId && !items.has(line.itemId) ? { ...line, itemId: "" } : line));
  const lines = [...old, ...kept.map(fresh)].sort((a, b) => (a.date === b.date ? (a.at < b.at ? -1 : a.at > b.at ? 1 : 0) : a.date < b.date ? -1 : 1));
  // Belgeler: taksitli faturanın kart tutarı ve taksitleri bugünkü karttan.
  const invoices = [
    ...history.invoices.map(invoice => (invoice.planId ? { ...invoice, planTotal: Number(cards.get(invoice.planId)?.devirTotal) || 0, schedule: (live.schedules?.get(invoice.planId) || []).map(({ dueDate, amount }) => ({ dueDate, amount })) } : invoice)),
    ...(live.invoices || []).map(invoice => {
      const original = originalOf(invoice.originalId, history) || refOf("invoices", invoice.id, "original_id");
      return original === (invoice.originalId || "") ? invoice : { ...invoice, originalId: original };
    }),
  ];
  // Bağlar: hedef eski yılın taksitli faturasıysa bağ yok sayılır (fatura kendi kartıyla kapanır; settleTables ile aynı kural).
  const planned = new Set(history.invoices.filter(invoice => invoice.planId).map(invoice => invoice.id));
  const links = joined(history.links, []);
  for (const line of kept) {
    const linked = live.links?.get(line.id);
    const target = linked ? originalOf(linked, history) : line.origin === "cheque" ? originalOf(needs?.chequeRefs?.get(line.id), history) : refOf("account_entries", line.id, "invoice_id");
    if (target && (target === linked || !planned.has(target))) links.set(line.id, target);
  }
  // Karşılıksız ↔ alış / veriliş: eski yılda alınmış çekin satırı geçmişten.
  const chequeEvents = joined(history.chequeEvents, [...(live.chequeEvents || [])].filter(([id]) => !needs?.bounces?.has(id)));
  const reversals = joined(history.reversals, live.reversals || []);
  const lastOf = new Map();
  for (const line of old) if (line.origin === "cheque" && ["receive", "issue", "endorse"].includes(history.chequeEvents.get(line.id))) lastOf.set(line.sourceId, line.id);
  for (const line of kept) if (line.origin === "cheque" && chequeEvents.get(line.id) === "bounce" && !reversals.has(line.id) && lastOf.has(line.sourceId)) reversals.set(line.id, lastOf.get(line.sourceId));
  const numberOf = id => history.numbers.get(id) || "";
  const offsets = [
    ...history.offsets.map(offset => ({ ...offset, label: `Mahsup${numberOf(offset.counterId) ? ` · ${numberOf(offset.counterId)}` : ""}` })),
    ...(live.offsets || []).filter(offset => offset.date > K).map(offset => ({
      ...offset,
      invoiceId: originalOf(offset.invoiceId, history) || refOf("invoice_offsets", offset.id, "invoice_id"),
      counterId: originalOf(offset.counterId, history) || refOf("invoice_offsets", offset.id, "counter_id"),
      ...(KALEM.test(offset.counterId) || !offset.counterId ? { counterType: history.numbers.has(originalOf(offset.counterId, history) || refOf("invoice_offsets", offset.id, "counter_id")) ? "invoice" : "entry" } : {}),
    })),
  ];
  const posRefunds = joined(history.posRefunds, pick(live.posRefunds, kept));
  for (const line of kept) {
    const origin = needs?.lateRefunds.get(line.id);
    if (origin && history.posSales.has(origin)) posRefunds.set(line.id, history.posSales.get(origin));
  }
  return {
    ...live, lines, invoices, links, chequeEvents, reversals, offsets, posRefunds, writeOffs: joined(history.writeOffs, pick(live.writeOffs, kept)),
    dueDates: joined(history.dueDates, pick(live.dueDates, kept)), promises: joined(history.promises, pick(live.promises, kept)),
    linkTimes: joined(history.linkTimes, pick(live.linkTimes, kept)), linkMoments: joined(history.linkMoments, pick(live.linkMoments, kept)),
    archiveReturns: null, devir: devirIndex(rows, history),
  };
}

// ---------- Sonucun devir kimliklerine çevirisi ----------
/** Eski yıl kalemi → devrin satır kimliği. Satırı olmayan kalemde (31.12'de kapalıyken yeniden açılan) kimlik devrin YAZACAĞI kimliktir (historyRows). */
function devirIndex(rows, history) {
  const byInvoice = new Map();
  const byLine = new Map();
  let net = "";
  for (const line of rows) {
    const id = String(line.id);
    if (!isDevirId(id)) continue;
    if (NET_ROW.test(id)) net ||= id;
    else if (KALEM.test(id) && !id.includes("-kalem-plan:")) (id.includes("-kalem-inv:") ? byInvoice : byLine).set(originalOf(id, history), id);
  }
  // Tamamı şüpheliye alınmış faturasız borcun yalnız şüpheli satırı yazılmıştır.
  for (const [rowId, lineId] of history.aliases) if (!byLine.has(lineId) && rowId.startsWith(`devir-${history.year}-`)) byLine.set(lineId, rowId);
  const invoices = new Set(history.invoices.map(invoice => invoice.id));
  const lines = new Map(history.lines.map(line => [line.id, line]));
  const rowOf = item => {
    if (item.kind === "invoice") return invoices.has(item.invoiceId) ? byInvoice.get(item.invoiceId) || `devir-${history.year}-kalem-inv:${item.invoiceId}` : "";
    const line = lines.get(item.lineId);
    if (!line || line.origin === "plan") return "";
    // Avans / fazla ödeme (yükümlülük olmayan alacak) devrin net satırındadır.
    return byLine.get(item.lineId) || (item.sign < 0 && !item.due ? net : "") || `devir-${history.year}-kalem-line:${item.lineId}`;
  };
  const keyOf = (item, rowId) => `${item.kind === "invoice" ? "inv" : "line"}:${rowId}`;
  return { rowOf, keyOf, invoices, year: history.year, cards: new Set(rows.filter(line => line.devirCard).map(line => line.planId)) };
}
/** Fatura durumu geçişinin kalemi için devir satırının kimliği; devir kalemi değilse "". */
export const devirRowOf = (input, item) => (input.devir ? input.devir.rowOf(item) : "");
/** Geçmişle okunan caride 31.12'ye kadar satış ↔ alış netleşmesi var mı (net: net geçiş). Yeni yılın parası netleşmeyi kaydırabilir: devir o cariyi işaretler (summary.n), geçmişi hep okunur. */
export function hasOldNetting(input, net) {
  if (!input.devir) return false;
  const K = `${input.devir.year}-12-31`;
  return net.items.some(item => item.sign > 0 && item.due && item.closures.some(({ payer, amount, date, mode, reverse }) => !reverse && payer?.due && mode !== "offset" && mode !== "linked" && amount > 0 && date <= K));
}
/**
 * Geçmişle hesaplanan sonuç → okuyucuların beklediği devir biçimi. Eski yıl faturası `invoices`'tan çıkar, kalemi kendi satırıyla "entry" olur; net: net geçiş (kalemlerin yönü ve rolü). Taksitler aynen.
 * Fatura durumu (devirSideOf) ikizinkidir (S-256-1 = A): devir satırı NET açığı taşısa da Açık Faturalar satışı ve alışı ayrı gösterir; Gecikmiş, Yaşlandırma ve Nakit Akışı net geçişten okur
 * (S-K4B2-4 = A).
 */
export function translateDevir(result, input, net) {
  const { devir } = input;
  if (!devir) return result;
  const rows = new Map(); // kuyruk anahtarı → { id, key }
  for (const item of net.items) {
    const id = devir.rowOf(item);
    if (id) rows.set(item.key, { id, key: devir.keyOf(item, id) });
  }
  const renamed = item => {
    const row = rows.get(item.key);
    if (!row) return item;
    return { ...item, key: row.key, lineId: row.id, ...(item.kind === "invoice" ? { kind: "entry", invoiceId: "", ...(item.origin ? { origin: "account" } : {}) } : {}) };
  };
  result.items = result.items.map(renamed);
  result.doubtful = { ...result.doubtful, items: result.doubtful.items.map(renamed) };
  for (const item of net.items) {
    const row = rows.get(item.key);
    if (!row) continue;
    if (item.kind === "invoice") {
      const state = result.invoiceNet.get(item.invoiceId);
      result.entries.set(row.id, { side: item.sign > 0 ? "receivable" : "payable", remaining: roundMoney((state?.remaining || 0) + (state?.covered || 0)), covered: state?.covered || 0 });
      result.invoiceNet.delete(item.invoiceId);
    } else if (result.entries.has(item.lineId)) {
      const state = result.entries.get(item.lineId);
      result.entries.delete(item.lineId);
      result.entries.set(row.id, state);
    }
  }
  for (const id of devir.invoices) {
    result.invoices.delete(id);
    result.invoiceNet.delete(id);
  }
  // Devir planının okuyucuları (sayılmayan alanlar) aynı anahtarlarla sorar.
  const keyFor = new Map([...rows].map(([from, { key }]) => [key, from]));
  const shares = map => new Map([...map].map(([id, own]) => [id, new Map([...own].map(([key, minor]) => [rows.get(key)?.key || key, minor]))]));
  for (const name of ["offsetShares", "returnShares"]) {
    const read = Object.getOwnPropertyDescriptor(result, name).get;
    let own = null;
    Object.defineProperty(result, name, { get: () => (own ||= shares(read())), enumerable: false, configurable: true });
  }
  const closuresOf = result.closuresOf;
  Object.defineProperty(result, "closuresOf", { value: (key, reverse) => closuresOf(keyFor.get(key) || key, reverse), enumerable: false, configurable: true });
  const heldOf = result.heldOf;
  Object.defineProperty(result, "heldOf", { value: key => heldOf(keyFor.get(key) || key), enumerable: false, configurable: true });
  return result;
}

// ---------- Geçmişten salt okunur satırlar ----------
/** Devir kaleminin kimliği → eski yıl belgesinin / hareketinin kimliği (iç içe devirlerde de); devir kalemi değilse kendisi. */
export const sourceOf = value => {
  let id = String(value || "");
  for (let match = KALEM.exec(id); match; match = KALEM.exec(id)) id = match[1];
  return id;
};
/** Kartın eski yıldaki tahsilat ve iadeleri, taksitleriyle: [{ id, itemId, kind, amount, date }]; carinin geçmişi yoksa null. */
export function historyCardEntries(store, accountId, planId, { tolerant = false } = {}) {
  const history = accountId ? readHistory(store, accountId, { tolerant }) : null;
  return history && history.lines.filter(line => line.planId === planId && (line.kind === "plan-in" || line.kind === "plan-out")).map(line => ({ id: line.id, itemId: line.itemId || "", kind: line.kind === "plan-in" ? "in" : "out", amount: line.credit || line.debit, date: line.date }));
}
/** Geçmişi olan cariler. */
export const historyAccounts = store => new Set(hasHistory(store) ? store.all("SELECT DISTINCT account_id AS id FROM devir_history").map(row => row.id) : []);
/**
 * Carinin faturasız borç hareketleri (Alacak Yaşlandırma'nın gün dayanağı), yeniden eskiye: [{ id, date, amount }]. Geçmişi olmayan caride null. Alıştan iade belgesi, devredilmemiş dosyadaki gibi, bugün AÇIK
 * tutarıyla harekettir (2.5.8 4-p1.11): openReturns() → Map(asıl satır kimliği → açık TL), yalnız iadesi olan caride çağrılır.
 */
export function historyMovements(store, accountId, openReturns = () => new Map()) {
  const history = readHistory(store, accountId, { tolerant: true });
  if (!history) return null;
  const returns = new Set(history.invoices.filter(row => row.kind === "purchase_return").map(row => row.id));
  const isReturn = line => line.origin === "invoice" && returns.has(line.sourceId);
  const open = returns.size ? openReturns() : null;
  return history.lines
    .filter(line => line.origin !== "plan" && (line.origin !== "invoice" || isReturn(line)) && (line.kind === "debt" || line.kind === "out") && line.debit > 0)
    .map(line => (isReturn(line) ? { ...line, debit: open.get(line.id) || 0 } : line))
    .filter(line => line.debit > 0)
    .map((line, index) => ({ line, index }))
    .sort((a, b) => (a.line.date !== b.line.date ? (a.line.date < b.line.date ? 1 : -1) : a.line.at !== b.line.at ? (a.line.at < b.line.at ? 1 : -1) : b.index - a.index))
    .map(({ line }) => ({ id: line.id, date: line.date, amount: line.debit }));
}
const RETURN_ROW = /^Devir: .+ (?:Alıştan|Satıştan) İade \(/;
const DOC_TITLES = Object.freeze({ sale_return: "Satıştan İade", purchase_return: "Alıştan İade" });
const dayText = day => day.split("-").reverse().join(".");
/**
 * Veri tabanında satırı olmayan devir kalemleri: wanted [{ id, accountId }] → Map(kimlik → { id, accountId, kind, planned: taksitli fatura mı, amount, date, dueDate, expectedDate, note }), devrin yazacağı biçimde (plan.mjs itemText).
 * Fatura kaleminin satırı, belge ilk kez seçilince yazılır (open-items.mjs openReopened).
 */
export function historyRows(store, wanted) {
  const out = new Map();
  const rows = hasHistory(store) ? wanted.filter(row => KALEM.test(row.id)) : [];
  const histories = rows.length ? readHistories(store, rows.map(row => row.accountId)) : new Map();
  for (const { id, accountId } of rows) {
    const history = histories.get(accountId);
    const row = history && historyRow(history, id);
    if (row) out.set(id, { id, accountId, ...row });
  }
  return out;
}
// Ayrıştırılmış geçmiş değişmez: kalemin satırı bir kez aranır.
const ROWS = new WeakMap();
function historyRow(history, id) {
  if (!ROWS.has(history)) ROWS.set(history, new Map());
  const known = ROWS.get(history);
  if (!known.has(id)) known.set(id, rowOfHistory(history, id));
  return known.get(id);
}
function rowOfHistory(history, id) {
  const source = originalOf(id, history);
  const invoice = id.includes("-kalem-inv:") ? history.invoices.find(row => row.id === source) : null;
  if (DOC_TITLES[invoice?.kind]) return null; // iade belgesinin kalemi cari satırınındır
  const line = history.lines.find(row => (invoice ? row.origin === "invoice" && row.sourceId === source && (row.kind === "debt" || row.kind === "credit") : row.id === source));
  if (!line) return null;
  const doc = line.origin === "invoice" ? history.invoices.find(row => row.id === line.sourceId) : null;
  const number = doc ? history.numbers.get(doc.id) || "" : "";
  const what = doc ? `${number || "Fatura"}${DOC_TITLES[doc.kind] ? ` ${DOC_TITLES[doc.kind]}` : ""}` : line.origin === "account" && line.kind === "debt" ? "Borç Yaz" : line.origin === "account" && line.kind === "credit" ? "Alacak Yaz" : "Cari Kalemi";
  return { kind: line.debit > 0 ? "debt" : "credit", planned: Boolean(doc?.planId), amount: line.debit || line.credit, date: line.date, dueDate: invoice?.dueDate || history.dueDates.get(line.id) || line.date, expectedDate: history.promises.get(line.id) || "", note: `Devir: ${what} (${dayText(line.date)})` };
}

/** Geçmişteki faturaların ve iade belgelerinin satırı olmayan devir kalemi kimlikleri (devirIndex rowOf ile aynı biçim). */
export function documentRowIds(history) {
  const returns = new Set(history.invoices.filter(invoice => DOC_TITLES[invoice.kind]).map(invoice => invoice.id));
  return [
    ...history.invoices.map(invoice => `devir-${history.year}-kalem-inv:${invoice.id}`),
    ...history.lines.filter(line => line.origin === "invoice" && returns.has(line.sourceId)).map(line => `devir-${history.year}-kalem-line:${line.id}`),
  ];
}

// ---------- Yazma (yalnız devir) ----------
/** Değersiz satırlarının düştüğü borçlar (S-258-50 = A); yalnız böyle satırı olan carinin gövdesine yazılır. */
const withWriteOffs = rows => (rows.length ? { w: rows.map(([id, debts]) => [id, debts.map(({ key, invoice, plan, minor, cover }) => [key, invoice, plan, minor, ...(cover ? [cover] : [])])]) } : {});
/** Budamadan ÖNCE: bütün carilerin eski yıl girdisi (önceki devrin geçmişi dahil). input: createObligationInput örneği. */
export function collectHistory(store, input, K) {
  const accounts = new Map();
  const later = new Set(store.all("SELECT id FROM invoices WHERE issue_date > ?", K).map(row => row.id));
  const numbers = new Map(store.all("SELECT id, number FROM invoices WHERE issue_date <= ? AND number <> ''", K).map(row => [row.id, row.number]));
  const posSales = new Map();
  try {
    for (const row of store.all("SELECT s.id, e.src_table AS tbl, e.src_id AS src FROM pos_sales s JOIN fin_events e ON e.id = s.event_id WHERE s.kind = 'sale' AND s.date <= ? AND e.src_id <> ''", K)) posSales.set(row.tbl === "plan_entries" ? `plan-entry:${row.src}` : row.src, row.id);
  } catch {
    // POS tabloları yok
  }
  const before = readHistories(store, store.all("SELECT account_id AS id FROM devir_history").map(row => row.id));
  for (const [id, given] of input.batchInputs(K, { history: "all" })) {
    const lines = given.lines.filter(line => line.date <= K && !(line.origin === "plan" && line.kind === "plan"));
    // Önceki devri geçmişsiz (2.5.4 ve öncesi) olan caride eski yıl satırları özet satırlardır: geçmiş yazılmaz, o carinin sayıları önceki sürümdeki yoldan sürer.
    if (!given.lines.some(line => line.date <= K) || given.lines.some(line => isDevirLine(line) || line.devirCard)) continue;
    const old = before.get(id);
    const invoices = given.invoices.filter(invoice => !later.has(invoice.id) && (invoice.status === "issued" || invoice.keptSplits));
    const indexOf = new Map(lines.map((line, index) => [line.id, index]));
    const own = map => [...(map || [])].filter(([lineId]) => indexOf.has(lineId));
    accounts.set(id, {
      returns: (invoices.some(row => row.kind === "sale_return" && row.status === "issued") || lines.some(line => line.stockReason === "return") ? 1 : 0) | (invoices.some(row => row.kind === "purchase_return" && row.status === "issued") || lines.some(line => line.stockReason === "preturn") ? 2 : 0),
      // Karttan ödenmiş pay kesmiş iade ya da fatura azaltması (coverFreed): kartın Alınan'ı o belgeden okunur, geçmiş her zaman açılır.
      always: invoices.some(row => row.keptCovers || row.coverFreed || String(row.editCuts || "").includes('"freed"')),
      body: {
        l: lines.map(line => packLine(line, { ...given, linkTimes: given.linkTimes || new Map(), linkMoments: given.linkMoments || new Map(), indexOf })),
        i: invoices.map(invoice => packInvoice(invoice, numbers.get(invoice.id) || old?.numbers.get(invoice.id))),
        o: given.offsets.filter(offset => offset.date <= K).map(offset => [offset.id, offset.invoiceId, offset.counterType === "invoice" ? 0 : 1, offset.counterId, packMoney(Number(offset.amount) || 0), packDay(offset.date), packAt(offset.createdAt)]),
        r: own(given.posRefunds),
        s: [...(old?.posSales || []), ...lines.filter(line => posSales.has(line.id)).map(line => [posSales.get(line.id), line.id])],
        a: [...(old?.aliases || [])],
        ...withWriteOffs(own(given.writeOffs)),
      },
    });
  }
  return accounts;
}

// Açık yükümlülük dizisi (K+1): sıra, kalem / taksit, vade, kalan, şüpheli pay; yükümlülük olmayan alacağın yalnız toplamı (mahsubun kilide sığmayan kısmı vade listelerinde kalemdir, kendi satırıyla); taksitlerin kapanışı;
// devir kalemlerinin fatura durumu. Kalemin kendi günü karşılaştırılmaz.
const openPicture = (result, sideOf, documents) => {
  let avans = 0;
  const rows = [];
  for (const item of result.items) {
    if (item.side === "payable" && !item.due && item.origin !== "offset") avans += cents(item.remaining);
    else rows.push([item.lineId || `${item.planId}:${item.itemId}`, item.vade, cents(item.remaining), cents(item.doubtful)]);
  }
  // Fatura durumunu yalnız fatura ve iade belgesi kalemleri okur (devir/open-items.mjs, routes/invoices.mjs Kapatılacak Fatura ve Mahsup Et); Borç Yaz kaleminin Kalan'ı `rows`tadır.
  const side = [...(sideOf(result) || [])].filter(([id, state]) => cents(state.remaining) && documents.has(id)).map(([id, state]) => [id, cents(state.remaining), cents(state.covered)]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  // Taksitlerin kapanışı (tahsilat / iade): kısa bölümün taşıdığı tutarlar kart penceresinde aynı görünmeli.
  const items = [...result.installments].flatMap(([planId, own]) => [...own].filter(([itemId, row]) => itemId !== "rest" || row.remaining).map(([itemId, row]) => [`${planId}:${itemId}`, cents(row.collected), cents(row.returned)])).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return { avans, rows, side, items };
};
/** İki resmin ayrıştığı ilk alan; aynıysa "". Devir sonucunda sınıf sınıf sayılır (gecmis.nedenler). */
function pictureGap(a, b) {
  if (a.avans !== b.avans) return "avans";
  const same = (x, y, at) => x.length === y.length && x.every((row, index) => row[at] === y[index][at]);
  const ids = list => list.map(row => row[0]).sort().join();
  if (ids(a.rows) !== ids(b.rows)) return "kalem";
  if (!same(a.rows, b.rows, 0)) return "sira";
  for (const [at, ad] of [[1, "vade"], [2, "kalan"], [3, "supheli"]]) if (!same(a.rows, b.rows, at)) return ad;
  if (!same(a.items, b.items, 0) || !same(a.items, b.items, 1) || !same(a.items, b.items, 2)) return "taksit";
  if (!same(a.side, b.side, 0)) return "fatura";
  return !same(a.side, b.side, 1) ? "fatura-kalan" : !same(a.side, b.side, 2) ? "fatura-kapsanan" : "";
}
// Kapanmış yılın taksitli faturasına yazılan iade kartı küçültmez, taksitini kapatır: kart penceresinde İade ile Kapanan'dır (routes/plans.mjs heldNotesOf; S151 = B), devrin saklı kapanışında da öyle.
function heldReturn(history, id, planId) {
  const doc = history.invoices.find(row => row.id === id);
  if (doc?.kind !== "sale_return") return false;
  const carries = field => {
    const value = typeof doc[field] === "string" ? JSON.parse(doc[field]) : doc[field];
    return Boolean(value) && (Array.isArray(value) ? value.includes(planId) : typeof value === "object" && planId in value);
  };
  return !carries("keptCovers") && (carries("heldCuts") || history.invoices.some(row => row.id === doc.originalId && row.planId === planId));
}
/** Aynı iadelerden arşive ayrılmış olanlar (ids: iade kimlikleri): [{ id, number, date }]. */
export function pastHeldReturns(store, accountId, planId, ids) {
  const history = accountId && hasHistory(store) ? readHistory(store, accountId, { tolerant: true }) : null;
  return history ? ids.filter(id => heldReturn(history, id, planId)).map(id => ({ id, number: history.numbers.get(id) || "", date: dayOfDocument(history, id) })) : [];
}
const objectOf = value => (typeof value === "string" ? JSON.parse(value) : value);
const dayOfDocument = (history, id) => history.lines.find(line => line.origin === "invoice" && line.sourceId === id)?.date || "";
/** Kapanmış yılda, dönem kilitliyken yazılmış ve arşive ayrılmış satıştan iadeler. */
const lockedReturns = history => (history?.invoices || []).filter(row => row.kind === "sale_return" && row.status === "issued" && Number(row.lockMark) === 1);
/** O iadelerden kartın faturasına yazılmış olanların kartta tutulan payı (parası geri verilen kısım düşülür), yazım sırasıyla: [{ id, originalId, date, amount, items }]. */
export function pastCardHeld(store, accountId, planId) {
  const history = accountId && hasHistory(store) ? readHistory(store, accountId, { tolerant: true }) : null;
  return lockedReturns(history).filter(row => heldReturn(history, row.id, planId)).map(row => {
    const lines = history.lines.filter(line => line.origin === "invoice" && line.sourceId === row.id);
    const items = objectOf(row.heldCuts)?.[planId];
    return { id: row.id, originalId: row.originalId, date: lines[0]?.date || "", amount: roundMoney(lines.reduce((sum, line) => sum + line.credit - line.debit, 0)), ...(Array.isArray(items) ? { items } : {}) };
  });
}
/** O iadelerden faturasını bu Mevcut Borç kartı içine almış olanlar (keptCovers): [{ id, date, originDay }]. */
export function pastCoverKept(store, accountId, planId) {
  const history = accountId && hasHistory(store) ? readHistory(store, accountId, { tolerant: true }) : null;
  const covers = row => {
    const value = objectOf(row.keptCovers);
    return Boolean(value) && (Array.isArray(value) ? value.includes(planId) : planId in value);
  };
  return lockedReturns(history).filter(covers).map(row => ({ id: row.id, date: dayOfDocument(history, row.id), originDay: dayOfDocument(history, row.originalId) }));
}
/** pastCardHeld'i boş olmayabilecek kartlar (Cari Listesi). accountsJson: yalnız bu cariler. Geçmiş yalnız iadesi olan, faturası arşivde kartı olan caride açılır. */
export function pastHeldPlans(store, accountsJson = null) {
  if (!hasHistory(store)) return [];
  const cards = store.all(`SELECT p.id, p.account_id AS accountId, substr(h.data, 1, instr(h.data, '|') - 1) AS head FROM archive_refs r JOIN plans p ON p.id = r.src_id AND p.deleted_at IS NULL
      JOIN devir_history h ON h.account_id = p.account_id WHERE r.src_table = 'plans' AND r.field = 'invoice_id' AND r.archive_id <> ''${accountsJson ? " AND p.account_id IN (SELECT value FROM json_each(?))" : ""}`, ...(accountsJson ? [accountsJson] : []))
    .filter(card => (decodeHead(String(card.head || ""))?.summary.r ?? 1) & 1);
  const histories = readHistories(store, cards.map(card => card.accountId));
  return cards.filter(card => {
    const history = histories.get(card.accountId);
    return lockedReturns(history).some(row => heldReturn(history, row.id, card.id));
  }).map(card => card.id);
}
/**
 * Devrin yeni yıl işleminde, açılışlar yazıldıktan SONRA (collected: collectHistory'nin budamadan önce topladığı). Cari başına TEK satır; önceki devrin satırı budamada silinmiştir.
 * queue: { buildObligations, devirSideOf, nettedAt, openCardPieces } (lib/obligation-queue.mjs), input: yeni yıl kopyasının createObligationInput örneği. Dönüş: { satir, isaretli, nedenler: { alan: adet } }.
 */
export function writeHistory(store, { input, queue }, { K, runId, at, collected }) {
  const year = K.slice(0, 4);
  const insert = store.db.prepare("INSERT INTO devir_history (account_id, year, run_id, data, created_at) VALUES (?, ?, ?, ?, ?)");
  const next = new Date(Date.parse(`${K}T00:00:00Z`) + DAY).toISOString().slice(0, 10);
  const doubtful = new Set(store.all("SELECT DISTINCT account_id AS id FROM doubtful_receivables").map(row => row.id));
  const closedCards = new Set(store.all("SELECT id FROM plans WHERE status = 'closed'").map(row => row.id));
  const notes = new Map(store.all("SELECT id, account_id AS party, note, due_date AS due FROM account_entries WHERE id >= 'devir-' AND id < 'devir.' AND id LIKE 'devir-____-supheli-%f'").map(row => [row.id, row]));
  const notesOf = new Map();
  for (const row of notes.values()) notesOf.set(row.party, [...(notesOf.get(row.party) || []), row]);
  const inputs = input.batchInputs(next, { history: "none" });
  const lockAt = input.lockResolver({ devir: true }); // okurken de böyle (obligation-input.mjs withExtras)
  let flagged = 0;
  const reasons = {};
  let count = 0;
  for (const [id, own] of collected) {
    const given = inputs.get(id);
    if (!given) continue;
    const isOld = line => line.date <= K || isDevirLine(line) || line.devirCard;
    const base = { ...given, lines: given.lines.filter(isOld), offsets: [] };
    const summary = { ...(own.returns ? { r: own.returns } : {}) };
    const history = historyOf({ year, runId, createdAt: at, summary, body: own.body });
    const merged = queue.buildObligations(input.withStockCuts(mergeHistory({ ...base, lockAt }, history, null)));
    const lineOf = new Map(history.lines.map(line => [line.id, line]));
    // Yıl sonunda satış ↔ alış netleşmiş caride yeni yılın bağsız parası netleşmeyi çözebilir (kuyruk: unnet) — geçmişi olmayan yolda o netleşme bilinmez.
    if (queue.nettedAt(merged)) summary.n = 1;
    // Taksitlerin K'deki kapanışı, türüyle; tutarın kapanışlarda görünmeyen kısmı (para dışı eksik) ayrı.
    const closures = new Map();
    for (const card of base.lines.filter(line => line.devirCard)) {
      const schedule = given.schedules.get(card.planId) || [];
      const items = {};
      let loose = 0;
      const state = merged.installments.get(card.planId);
      for (const piece of queue.openCardPieces({ planId: card.planId, date: card.date, total: cents(card.devirTotal), paid: 0 }, schedule)) {
        const itemId = piece.itemId || "rest";
        const closed = piece.amount - cents(state?.get(itemId)?.remaining);
        if (!(closed > 0)) continue;
        const kinds = [0, 0, 0, 0, 0];
        let held = 0;
        for (const closure of merged.closuresOf(`plan:${card.planId}:${itemId}`)) {
          const back = heldReturn(history, lineOf.get(closure.lineId)?.sourceId, card.planId);
          if (back) held += closure.minor;
          kinds[CLOSURE_KINDS.indexOf(back ? "iade" : closure.type)] += closure.minor;
          if (lineOf.get(closure.lineId)?.planId !== card.planId) loose = 1;
        }
        // Kartın gününe sonradan yazılan Alacak Yaz / alış kapanış değil kırpmadır: göstergedeki payıyla taşınır (obligation-queue.mjs lateNetting).
        const shown = state?.get(itemId);
        // 2.5.7: iadenin küçülttüğü kartta iadenin kapattığı taksiti göstergede para / Alacak Yaz / alış kapatmıştır (coverShares) — aşan pay iadeden düşer.
        for (const [index, field] of ["collected", "", "nettedNote", "nettedBuy"].entries()) if (field) kinds[index] = Math.max(kinds[index], cents(shown?.[field]) - (index ? 0 : held));
        kinds[1] -= Math.min(kinds[1], Math.max(0, kinds.reduce((sum, minor) => sum + minor, 0) - closed));
        kinds[4] = closed - kinds.reduce((sum, minor) => sum + minor, 0);
        items[itemId] = kinds;
        if (!closures.has(card.planId)) closures.set(card.planId, new Map());
        closures.get(card.planId).set(itemId, kinds);
      }
      (summary.k ||= {})[card.planId] = [cardPrint(card.devirTotal, closedCards.has(card.planId), schedule), ...(Object.keys(items).length ? [items, ...(loose ? [loose] : [])] : [])];
    }
    // Tamamı şüpheliye alınmış faturasız borcun satırı: hareket günü ve vadesiyle eşlenir (devir satırı kalemi söylemez).
    const pieces = (notesOf.get(id) || []).map(row => ({ id: row.id, day: movementDayOf(row.note) || row.due, due: row.due })).filter(row => doubtfulPieceOf(row.id)?.tag === "f");
    const written = new Set(base.lines.filter(line => KALEM.test(line.id)).map(line => originalOf(line.id, history)));
    for (const line of history.lines) {
      if (line.origin === "plan" || line.origin === "invoice" || !(line.debit > 0) || written.has(line.id)) continue;
      const due = history.dueDates.get(line.id) || line.date;
      const piece = pieces.find(row => row.day === line.date && row.due === due);
      if (piece) own.body.a.push([piece.id, line.id]);
    }
    // Şüpheli kaydı olan caride geçmiş zaten okunur; öbürlerinde K+1 günü iki yol aynı açık kalemleri vermeli.
    // 2.5.8 (S8): 31.12'de satırı yazılmamış ama açık duran eski belge de karşılaştırılır; yoksa geçmiş okunmaz, belge ikinci devirden sonra Açık Faturalar'dan düşer.
    const documents = new Set([...documentRowIds(history), ...base.lines.filter(line => line.id.includes("-kalem-inv:") || RETURN_ROW.test(line.note || "")).map(line => line.id)]);
    const picture = given => openPicture(queue.buildObligations(given), queue.devirSideOf, documents);
    const reason = own.always ? "tutulan-kapsam" : doubtful.has(id) ? "" : pictureGap(picture({ ...base, devirClosures: closures }), openPicture(merged, queue.devirSideOf, documents));
    const needed = Boolean(reason);
    if (needed) {
      flagged += 1;
      reasons[reason] = (reasons[reason] || 0) + 1;
    }
    insert.run(id, year, runId, encodeHistory({ needed, summary, body: own.body }), at);
    count += 1;
  }
  return { satir: count, isaretli: flagged, nedenler: reasons };
}
