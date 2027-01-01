// Silinenler listesinin süzülmesi ve sayfalanması (2.5.8, 15/4). Liste türden türe ayrı yerden toplanır (routes/trash.mjs); arama, tür, kişi ve tarih hepsine burada aynı kuralla uygulanır.
// Arama yalnız satırda GÖRÜNEN ada ve ayrıntıya bakar: satırda yazmayan bilgi (ör. silinen faturanın kalemi) aranınca "burada var" denmez.
import { INVOICE_KINDS } from "./invoice-math.mjs";
import { AUDIT_PAGE_SIZES, amountOf, dayOf, foldText, termsOf } from "./audit-log.mjs";

export const TRASH_PAGE_SIZE = AUDIT_PAGE_SIZES[0];
/** "Tür" süzgeci → öğe türleri (seçenekler client/admin.html). Cari hareketi hem carinin hem paranın süzgecindedir. */
export const TRASH_GROUPS = Object.freeze({
  row: ["row", "tab", "column"],
  document: ["document"],
  free: ["free-sheet", "free-row", "free-column"],
  account: ["account", "account-entry"],
  money: ["payment", "cash", "plan", "plan-item", "plan-group", "plan-entry", "account-entry"],
  bank: ["bank-account", "pos"],
  invoice: ["invoice", "invoice-batch", "invoice-offset"],
  offer: ["offer", "order"],
  cheque: ["cheque"],
  stock: ["stock", "stock-move"],
  doubtful: ["doubtful", "doubtful-provision", "doubtful-writeoff"],
  history: ["note", "phone", "lien"],
  staff: ["staff"],
});

/** En yeni silinen üstte; aynı anda silinenlerde listeye son giren üstte. Sıra her istekte aynıdır: sayfalar arasında satır yinelenmez, atlanmaz. */
export const newestFirst = items =>
  items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.deletedAt < b.item.deletedAt ? 1 : a.item.deletedAt > b.item.deletedAt ? -1 : b.index - a.index))
    .map(({ item }) => item);

const DATES = /(?<!\d)(\d{2})\.(\d{2})\.(\d{4})(?!\d)/g;
const NUMBERS = /(?<![\d.,])(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?(?!\d|[.,]\d)/g;
const fold = value => foldText(String(value ?? "").normalize("NFC"));
const numberOf = token => Number(token.replace(/\./g, "").replace(",", "."));

/** Satırda görünenler: metnin tamamı, kuruşlu tutarları çıkarılmış metin, günler, tutarlar. Tutar olan sözcük çıkarılmış metinde aranır: "250,50" araması 1.250,50'yi, "300" araması 1.300,00'ü getirmez. */
function shownOf({ title, detail }) {
  const shown = `${title || ""} ${detail || ""}`;
  const plain = shown.replace(DATES, " ");
  return {
    text: fold(shown),
    words: fold(shown.replace(NUMBERS, token => (token.includes(",") ? " " : token))),
    days: [...shown.matchAll(DATES)].map(([, d, m, y]) => `${y}-${m}-${d}`),
    amounts: (plain.match(NUMBERS) || []).map(numberOf),
  };
}
function termTest(term) {
  const word = fold(term);
  const day = dayOf(term);
  // Ada başka biçimde yazılmış gün ("Dekont 5.1.2026", "Ekran 2026-12-15") aynen aranır.
  if (day) return (shown, deletedDay) => deletedDay === day || shown.days.includes(day) || shown.text.includes(word);
  const amount = amountOf(term);
  // Tutar değil: ada bitişik ölçü ("Kablo 3x2,5 NYM", "Un 2,5kg") olduğu gibi aranır.
  if (amount === null) return shown => shown.text.includes(word);
  // Kuruş yazıldıysa tutar tam tutar; yazılmadıysa lirası ("1250" → 1.250,00 ve 1.250,50).
  const exact = /,\d|^\D*\d+\.\d{1,2}\D*$/.test(term);
  return shown => shown.words.includes(word) || shown.amounts.some(value => (exact ? value : Math.trunc(value)) === amount);
}
/** Silinme anı → gün: listenin gösterdiği saat diliminde (tz: tarayıcınınki; verilmezse ya da tanınmazsa sunucununki). */
function dayFormat(tz) {
  const options = { year: "numeric", month: "2-digit", day: "2-digit" };
  let format;
  try {
    format = new Intl.DateTimeFormat("sv-SE", { ...options, timeZone: tz || undefined });
  } catch {
    format = new Intl.DateTimeFormat("sv-SE", options);
  }
  return iso => {
    const at = new Date(iso);
    return Number.isNaN(at.getTime()) ? "" : format.format(at);
  };
}

/** Süzgeç → öğe sınaması. query: { q, type, from, to, user, tz }. */
export function trashFilter({ q = "", type = "", from = "", to = "", user = "", tz = "" } = {}) {
  const kinds = type ? new Set(Object.hasOwn(TRASH_GROUPS, type) ? TRASH_GROUPS[type] : [type]) : null;
  const terms = termsOf(q).map(termTest);
  const dayAt = dayFormat(tz);
  return item => {
    if (kinds && !kinds.has(item.kind)) return false;
    if (user && item.actorId !== user) return false;
    if (!from && !to && !terms.length) return true;
    const day = dayAt(item.deletedAt);
    if ((from && !(day >= from)) || (to && !(day && day <= to))) return false;
    if (!terms.length) return true;
    const shown = shownOf(item);
    return terms.every(test => test(shown, day));
  };
}

const lira = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
/** Birlikte silinenlerin Silinenler'deki satırı; members: hâlâ silinmiş duran belgeler (en yenisi üstte). */
function batchRow(batch, members) {
  const kinds = new Map();
  for (const item of members) {
    const label = INVOICE_KINDS[item.invoiceKind]?.label || "Fatura";
    const sum = kinds.get(label) || { n: 0, payable: 0 };
    kinds.set(label, { n: sum.n + 1, payable: sum.payable + (Number(item.payable) || 0) });
  }
  return {
    id: `batch:${batch}`,
    kind: "invoice-batch",
    title: `${members.length} belge birlikte silindi`,
    // Satış ile alış toplanmaz: her türün adedi ve tutarı ayrı.
    detail: [...kinds].map(([label, { n, payable }]) => `${label}: ${n} belge, ${lira.format(payable)}`).join(" · "),
    deletedAt: members[0].deletedAt,
    actorName: members[0].actorName,
    restorable: true,
    note: "Hepsini Geri Yükle dönebilenleri geri yükler; dönemeyenin nedeni yanında yazar.",
    members,
  };
}
/** 2.5.8 (S-258-32 = A): birlikte silinen faturalar tek satırdır. Süzgece biri bile uyan grup bütünüyle gelir (Hepsini Geri Yükle grubun tamamına uygulanır); tek belgesi kalan grup olağan satırdır. */
function groupBatches(found, items) {
  const groups = new Map();
  for (const item of items) if (item.batch) groups.set(item.batch, [...(groups.get(item.batch) || []), item]);
  const seen = new Set();
  return found.flatMap(item => {
    const members = groups.get(item.batch);
    if (!members || members.length < 2) return [item];
    if (seen.has(item.batch)) return [];
    seen.add(item.batch);
    return [batchRow(item.batch, members)];
  });
}

/** Süzülmüş sayfa: { rows, total, page, pages, size, people }. Süzgeç daraldıysa istenen sayfa artık yoktur: son sayfa verilir. people: listedeki silenler ("Kişi" süzgeci). */
export function trashPage(items, query = {}) {
  const found = groupBatches(items.filter(trashFilter(query)), items);
  const size = TRASH_PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(found.length / size));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(query.page)) || 1));
  const people = new Map();
  for (const item of items) if (item.actorId && item.actorName) people.set(item.actorId, item.actorName);
  return {
    rows: found.slice((page - 1) * size, page * size),
    total: found.length,
    page,
    pages,
    size,
    people: [...people].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, "tr")),
  };
}
