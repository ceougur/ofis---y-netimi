// Değişiklik Geçmişi'nin okunması (2.5.7 K1): süzgeç ve sayfalama SQL'de; birlikte silinen belgeler tek satır; ayrıntı satırı, "kaydım nerede" cümlesi ve Excel. Yalnız OKUR.
// Ad, tutar ve numara önce izin kendisinden, eski kayıtta yoksa programdaki kayıttan ya da Silinenler'den okunur; hiçbirinde yoksa o parça yazılmaz (boş kutu görünmez).
import { AUDIT_GROUPS, AUDIT_LABELS, CLOSED_PLAN_SQL, DELETIONS_FILTER, DELETION_TYPES, auditLabel, closesPlan, isDeletion } from "./audit-catalog.mjs";
import { bookTypeLabel } from "./book-type.mjs";
import { parseJson } from "./http.mjs";
import { DIRECTIONS, INSTRUMENTS } from "./cheques.mjs";
import { DOUBTFUL_REASONS } from "./doubtful-gl.mjs";
import { INVOICE_KINDS } from "./invoice-math.mjs";
import { canUser } from "./permissions.mjs";

export const AUDIT_PAGE_SIZES = Object.freeze([50, 100, 200]);
export const AUDIT_EXPORT_MAX = 50_000;
const NEEDLE_MAX = 120;
const PAGE_MAX = 1_000_000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
// Biçimleyici bir kez kurulur: on binlerce satırlık Excel'de satır başına kurmak sürenin yarısıydı.
const MONEY = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
const moneyText = value => MONEY.format(Number(value) || 0);
const dayText = iso => (DAY.test(String(iso || "").slice(0, 10)) ? String(iso).slice(0, 10).split("-").reverse().join(".") : "");
const two = value => String(value).padStart(2, "0");
/** Anın sunucu bilgisayarın saatindeki gün ve saati ("26.12.2026", "14.32"). */
export const stampOf = iso => {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? { day: "", time: "" } : { day: `${two(at.getDate())}.${two(at.getMonth() + 1)}.${at.getFullYear()}`, time: `${two(at.getHours())}.${two(at.getMinutes())}` };
};
// Saatin bulunma eki okunuşuna göre: 14.32'de, 14.30'da, 14.43'te, 09.00'da.
const IN = { 0: "da", 1: "de", 2: "de", 3: "te", 4: "te", 5: "te", 6: "da", 7: "de", 8: "de", 9: "da", 10: "da", 20: "de", 30: "da", 40: "ta", 50: "de" };
const atTime = time => {
  const [hour, minute] = time.split(".").map(Number);
  const read = minute || hour;
  return `${time}'${IN[read % 10 || read]}`;
};

// ---------- Arama ----------
// Büyük / küçük harf ve Türkçe işaret ayırmadan (İ-ı-i-I, ç-c, ş-s, ğ-g, ü-u, ö-o) SQLite GLOB sınıfı; LIKE yalnız ASCII harfte duyarsızdır.
const FOLDS = ["iıİI", "cçÇC", "sşŞS", "gğĞG", "uüÜU", "oöÖO"];
export function globOf(term) {
  let out = "*";
  for (const ch of term) {
    const fold = FOLDS.find(set => set.includes(ch));
    const lower = ch.toLocaleLowerCase("tr-TR");
    const upper = ch.toLocaleUpperCase("tr-TR");
    if (fold) out += `[${fold}]`;
    else if ("*?[".includes(ch)) out += `[${ch}]`;
    else if (lower !== upper && lower.length === 1 && upper.length === 1) out += `[${lower}${upper}]`;
    else out += ch;
  }
  return `${out}*`;
}
export const foldText = value => String(value ?? "").toLocaleLowerCase("tr-TR").replace(/[ıi̇]/g, "i").replace(/ç/g, "c").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o");
/** "1.250,50" · "1250,5" · "1250.5" → 1250.5; tutar değilse null. */
export function amountOf(term) {
  const raw = term.replace(/(₺|tl)$/i, "").replace(/^₺/, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(raw) || /^\d+(,\d{1,2})?$/.test(raw)) return Number(raw.replace(/\./g, "").replace(",", "."));
  return /^\d+\.\d{1,2}$/.test(raw) ? Number(raw) : null;
}
// 2.5.8 S-258-57: silinen kaydın yanında kullanıcının yazdığı neden olduğu gibi, kaydın iç kodu Türkçe adıyla yazar. Stok hareketindeki kod silme nedeni değil, hareketin türüdür.
const STOCK_RETURNS = { return: "Satıştan İade", preturn: "Alıştan İade" };
function reasonText(type, reason) {
  if (type === "stock.move.deleted") return STOCK_RETURNS[reason] || "";
  if (type === "doubtful.deleted") return `Neden: ${DOUBTFUL_REASONS[reason] || reason}`;
  return `Neden: ${type === "plan.deleted" && reason === "invoice-cancelled" ? "Fatura iptal edildi" : reason}`;
}
/** "26.12.2026" · "26.12" değil · "2026-12-26" → "2026-12-26"; gün değilse "". */
export function dayOf(term) {
  const found = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(term);
  const iso = found ? `${found[3]}-${two(found[2])}-${two(found[1])}` : DAY.test(term) ? term : "";
  return iso && !Number.isNaN(Date.parse(`${iso}T00:00:00Z`)) ? iso : "";
}
// "1.250,50 ₺", "₺ 1.250,50" ve "1.250,50 TL" tek parçadır (para birimi ayrı sözcük sayılsa tutar bulunmaz).
export const termsOf = q => String(q || "").slice(0, NEEDLE_MAX).replace(/\p{Cc}+/gu, " ").replace(/(\d)\s+(₺|tl)(?=\s|$)/giu, "$1$2").replace(/₺\s+(?=\d)/g, "₺").split(/\s+/).filter(Boolean).slice(0, 8);
/** Yerel günün başlangıç anı (ISO); after: ertesi günün başlangıcı. */
const dayStart = (iso, after = 0) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d + after).toISOString();
};

// Faturada carinin yalnız adı aranır: party_json'ın bütününde cari kimliği de (rastgele harf ve rakam) durur, "300" gibi yalın bir sayı ilgisiz faturayı getirirdi.
const PARTY_NAME = "CASE WHEN json_valid(party_json) THEN json_extract(party_json, '$.name') END";
// Adı izde yazmayan eski kayıtlar için: aranan metni taşıyan kayıtların kimlikleri.
const NAME_SOURCES = [
  ["accounts", ["name", "ref_no"]], ["plans", ["name", "ref_no"]], ["stock_items", ["name", "code"]], ["cheques", ["serial_no", "drawer"]], ["invoices", ["number", "paper_no", PARTY_NAME]], ["trade_docs", ["number", PARTY_NAME]],
  ["bank_accounts", ["name", "bank_name"]], ["pos_terminals", ["name"]], ["trash", ["title", "detail"], "ref"], ["case_documents", ["name", "case_title"]], ["fin_events", ["no", "description"]], ["bank_plans", ["description"]],
];
const IDS_MAX = 2000;
// Tablo kaydının durduğu yer: dosyadan gelen satır ve programda "Yeni Kayıt" ile eklenen kayıt (tablo, sayfa anahtarının alanı).
const ROW_TABLES = [["dataset_rows", "dataset_key"], ["records", "source_name"]];
// Geçmişi görme yetkisi (audit.view) programdaki kayıtları görme yetkisi DEĞİLDİR: izde yazmayan ad, tutar ve duran kayıt ancak o bölümü görebilen kullanıcıya okunur.
const TABLE_PERMISSIONS = {
  invoices: "invoices.view", trade_docs: "offers.view", accounts: "accounts.view", account_entries: "accounts.view", plans: "plans.view", plan_items: "plans.view", plan_entries: "plans.view", cheques: "cheques.view",
  payments: "cash.view", cash_entries: "cash.view", stock_items: "stock.view", stock_moves: "stock.view", bank_accounts: "bank.view", bank_plans: "bank.view", fin_events: "bank.view", pos_terminals: "bank.view", users: "users.manage",
};
const AREAS = { "invoices.view": "Fatura", "offers.view": "Teklif ve Sipariş", "accounts.view": "Cari", "plans.view": "Taksit", "cheques.view": "Çek / Senet", "cash.view": "Kasa", "stock.view": "Stok", "bank.view": "Banka", "users.manage": "Kullanıcılar" };
// Silinenler'deki öğenin türü → bölümü (listede olmayan tür: kayda bağlı not, telefon, haciz ve serbest sayfa; kaydı gören herkes görür).
const TRASH_TABLES = { invoice: "invoices", cheque: "cheques", cash: "cash_entries", payment: "payments", "account-entry": "account_entries", doubtful: "account_entries", "doubtful-provision": "account_entries", "doubtful-writeoff": "account_entries", "plan-entry": "plan_entries", "stock-move": "stock_moves", "plan-item": "plan_items", "plan-group": "plans", "invoice-offset": "invoices" };
/** Kullanıcı bu tablonun kaydını görebilir mi (createAuditLog can). */
export const auditSight = user => table => !TABLE_PERMISSIONS[table] || canUser(user, TABLE_PERMISSIONS[table]);

/** can(table): kullanıcının görme yetkisi (auditSight); verilmezse bütün bölümler okunur (yalnız yöneticinin Destek Dosyası). rowNames(rows) ve hiddenTabs(): tablo kaydının adı ve silinen sekmeler; cardOf({ id, key }): notun, telefonun, haczin bugün durduğu kart (case-page.mjs caseCards); companyCode: geri yükleme izinin şirketi. */
export function createAuditLog({ store, roleName = key => key, can = () => true, rowNames = () => [], hiddenTabs = () => [], cardOf = null, companyCode = "" }) {
  const known = new Map();
  const has = table => {
    if (!known.has(table)) known.set(table, can(table) && Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table)));
    return known.get(table);
  };
  const hiddenTrash = Object.keys(TRASH_TABLES).filter(kind => !can(TRASH_TABLES[kind]));
  const relatedIds = glob => {
    const ids = new Set();
    for (const [table, columns, key = "id"] of NAME_SOURCES) {
      if (ids.size >= IDS_MAX || !has(table)) continue;
      const hidden = table === "trash" && hiddenTrash.length ? " AND kind NOT IN (SELECT value FROM json_each(?))" : "";
      for (const row of store.all(`SELECT ${key} AS id FROM ${table} WHERE (${columns.map(column => `${column} GLOB ?`).join(" OR ")})${hidden} LIMIT ${IDS_MAX}`, ...columns.map(() => glob), ...(hidden ? [JSON.stringify(hiddenTrash)] : []))) if (row.id) ids.add(row.id);
    }
    // Silinen tablo kaydı: 2.5.6 ve öncesinin izinde ad yazmaz; satırın kendisi tabloda durur (izin kimliği silme kaydınındır).
    for (const [table, source] of ROW_TABLES) if (has("deleted_records") && has(table)) for (const row of store.all(`SELECT x.id FROM deleted_records x JOIN ${table} r ON r.${source} = x.source_name AND r.case_key = x.case_key WHERE r.values_json GLOB ? LIMIT ${IDS_MAX}`, glob)) ids.add(row.id);
    return [...ids];
  };

  function termWhere(term) {
    const parts = [];
    const args = [];
    const add = (sql, ...values) => {
      parts.push(sql);
      args.push(...values);
    };
    const day = dayOf(term);
    if (day) {
      add("instr(payload_json, ?) > 0", `"${day}`);
      add("(created_at >= ? AND created_at < ?)", dayStart(day), dayStart(day, 1));
      return { sql: `(${parts.join(" OR ")})`, args };
    }
    const glob = globOf(term);
    // Alan adlarında ve kimliklerde (rastgele harf ve rakam) aranmaz: "217" gibi yalın bir sayı ilgisiz silmeyi getirirdi. Önce satırın bütünü (hızlı), tutan satırda değerler tek tek.
    add(
      `CASE WHEN payload_json GLOB ? AND json_valid(payload_json) THEN EXISTS (SELECT 1 FROM json_tree(payload_json) v WHERE v.atom GLOB ? AND ((v.atom NOT GLOB '*????????-????-????-????-????????????' AND v.atom NOT GLOB 'ev-*-????????-????-????') OR v.atom = ?)) ELSE 0 END`,
      globOf(JSON.stringify(term).slice(1, -1)), glob, term,
    );
    add("actor_name GLOB ?", glob);
    add("entity_id = ?", term);
    const needle = foldText(term);
    const types = needle.length >= 3 ? Object.keys(AUDIT_LABELS).filter(type => foldText(AUDIT_LABELS[type]).includes(needle)) : [];
    if (types.length) add("type IN (SELECT value FROM json_each(?))", JSON.stringify(types));
    const amount = amountOf(term);
    if (amount !== null) {
      add("payload_json GLOB ?", `*:${amount}[,}]*`);
      add("payload_json GLOB ?", `*Minor":${Math.round(amount * 100)}[,}]*`);
    }
    const ids = relatedIds(glob);
    if (ids.length) {
      const list = JSON.stringify(ids);
      add("entity_id IN (SELECT value FROM json_each(?))", list);
      for (const key of ["accountId", "planId", "itemId"]) add(`(instr(payload_json, '"${key}":"') > 0 AND json_extract(payload_json, '$.${key}') IN (SELECT value FROM json_each(?)))`, list);
    }
    return { sql: `(${parts.join(" OR ")})`, args };
  }

  // Kaydedilmiş belge silinirken yazılan iptal izi silmenin parçasıdır, ayrı satır olmaz. 2.5.7'den beri işaretlidir (withDelete); eski sürümün izinde işaret yoktur: aynı kişinin aynı anda (5 sn)
  // yazdığı silme izinden ve nedeninden tanınır (silme nedeni boşsa iptalinki "Silindi"). Kullanıcının ayrıca yaptığı iptal bu eşlemeye girmez ve listede kalır.
  const WITH_DELETE = `(type = 'invoice.cancelled' AND (COALESCE(json_extract(payload_json, '$.withDelete'), 0) = 1 OR EXISTS (
    SELECT 1 FROM audit_events d WHERE d.entity_id = audit_events.entity_id AND d.type = 'invoice.deleted' AND d.rowid > audit_events.rowid AND d.actor_id = audit_events.actor_id
      AND julianday(d.created_at) - julianday(audit_events.created_at) BETWEEN 0 AND 5.0 / 86400
      AND COALESCE(NULLIF(json_extract(d.payload_json, '$.reason'), ''), 'Silindi') = json_extract(audit_events.payload_json, '$.reason'))))`;
  function typeWhere(type) {
    if (!type) return null;
    if (type === DELETIONS_FILTER) return { sql: `(type IN (SELECT value FROM json_each(?)) OR ${CLOSED_PLAN_SQL})`, args: [JSON.stringify(DELETION_TYPES)] };
    // Yalnız AUDIT_GROUPS'un kendi anahtarları grup sayılır ("constructor" gibi kalıtılan adlar önektir). LIKE'ın joker karakterleri (% _) önekte düz okunur.
    const prefixes = Object.hasOwn(AUDIT_GROUPS, type) ? AUDIT_GROUPS[type] : [type];
    return { sql: `(${prefixes.map(() => "type LIKE ? ESCAPE '\\'").join(" OR ")})`, args: prefixes.map(prefix => `${prefix.replace(/[\\%_]/g, ch => `\\${ch}`)}%`) };
  }

  /** Yalnız tarih aralığı (Hata Kaydı'nın last_at'i de bununla süzülür). */
  function rangeOf({ from = "", to = "" } = {}, column = "created_at") {
    const parts = [];
    if (DAY.test(from)) parts.push([`${column} >= ?`, dayStart(from)]);
    if (DAY.test(to)) parts.push([`${column} < ?`, dayStart(to, 1)]);
    return { sql: parts.map(([sql]) => sql).join(" AND ") || "1", args: parts.map(([, value]) => value) };
  }
  /** Süzgeç → { sql, args }. query: { type, from, to, actor, q }. Silmenin parçası olan iptal izi hiçbir listede (sayfa, Excel, rapor) ayrı satır değildir. */
  function whereOf(query = {}) {
    const parts = [];
    const add = part => part && parts.push(part);
    add(typeWhere(query.type));
    add(rangeOf(query));
    if (query.actor) add({ sql: "actor_id = ?", args: [query.actor] });
    for (const term of termsOf(query.q)) add(termWhere(term));
    parts.push({ sql: `NOT ${WITH_DELETE}`, args: [] });
    return { sql: parts.map(part => part.sql).join(" AND "), args: parts.flatMap(part => part.args) };
  }

  // ---------- Birlikte silinenler ----------
  const BATCHED = "type IN ('invoice.deleted', 'invoice.draft.deleted', 'invoice.cancelled') AND instr(payload_json, '\"batch\":{\"id\":\"') > 0";
  const COLUMNS = "rowid AS seq, id, type, entity_id AS entityId, actor_id AS actorId, actor_name AS actorName, payload_json AS payloadJson, created_at AS createdAt";
  const rowOf = ({ payloadJson, seq, ...row }) => ({ ...row, payload: parseJson(payloadJson) || {} });
  /** Toplu işlemlerin izleri (silmenin parçası olan iptal izleri hariç), yazılış sırasıyla: kimlik → satırlar. Sayfadaki bütün gruplar tek taramada okunur. */
  function batchesOf(ids) {
    const out = new Map(ids.map(id => [id, []]));
    if (out.size) for (const row of store.all(`SELECT ${COLUMNS} FROM audit_events WHERE ${BATCHED} AND json_extract(payload_json, '$.batch.id') IN (SELECT value FROM json_each(?)) AND NOT ${WITH_DELETE} ORDER BY rowid`, JSON.stringify([...out.keys()])).map(rowOf)) out.get(row.payload.batch.id)?.push(row);
    return out;
  }
  const batchRows = id => batchesOf([String(id)]).get(String(id));
  /** İzin toplu işlemindeki belge sayısı; tek işlemde 0. */
  const togetherOf = event => (event.payload?.batch ? batchRows(event.payload.batch.id).length : 0);

  function select(query, { limit, offset }) {
    const where = whereOf(query);
    // Aramalı süzgeç satırların metnini okur: bir kez taranır, sayım ve sayfa çıkan listeden (100 bin satırda üç tarama yerine bir).
    if (termsOf(query.q).length) {
      const seen = new Set();
      const seqs = [];
      for (const row of store.all(`SELECT rowid AS seq, CASE WHEN ${BATCHED} THEN json_extract(payload_json, '$.batch.id') END AS batch FROM audit_events WHERE ${where.sql} ORDER BY created_at DESC, rowid DESC`, ...where.args)) {
        if (row.batch && seen.has(row.batch)) continue;
        if (row.batch) seen.add(row.batch);
        seqs.push(row.seq);
      }
      const rows = store.all(`SELECT ${COLUMNS} FROM audit_events WHERE rowid IN (SELECT value FROM json_each(?)) ORDER BY created_at DESC, rowid DESC`, JSON.stringify(seqs.slice(offset, offset + limit)));
      return { total: seqs.length, rows: rows.map(rowOf) };
    }
    const heads = new Set();
    const hidden = [];
    // Yeniden eskiye: grubun ilk görülen (en yeni) izi satır olur, öbürleri açılınca listelenir.
    for (const row of store.all(`SELECT rowid AS seq, json_extract(payload_json, '$.batch.id') AS batch FROM audit_events WHERE ${BATCHED} AND ${where.sql} ORDER BY created_at DESC, rowid DESC`, ...where.args)) {
      if (heads.has(row.batch)) hidden.push(row.seq);
      else heads.add(row.batch);
    }
    const total = store.get(`SELECT COUNT(*) AS n FROM audit_events WHERE ${where.sql}`, ...where.args).n - hidden.length;
    const rows = store.all(
      `SELECT ${COLUMNS} FROM audit_events WHERE ${where.sql}${hidden.length ? " AND rowid NOT IN (SELECT value FROM json_each(?))" : ""} ORDER BY created_at DESC, rowid DESC LIMIT ? OFFSET ?`,
      ...where.args, ...(hidden.length ? [JSON.stringify(hidden)] : []), limit, offset,
    );
    return { total, rows: rows.map(rowOf) };
  }

  // ---------- Okunur satır ----------
  const nameOf = (table, id) => (id && has(table) ? store.get(`SELECT name FROM ${table} WHERE id = ?`, String(id))?.name || "" : "");
  const trashOf = (ref, table) => (ref && can(table) && has("trash") ? store.get("SELECT kind, title, detail, payload_json AS payloadJson FROM trash WHERE ref = ? ORDER BY rowid DESC LIMIT 1", String(ref)) : null);
  const rowLabel = (key, name) => (name.includes(key) ? name : [key, name].filter(Boolean).join(" · "));
  /** Adı izde yazmayan (2.5.6 ve öncesi) silinmiş tablo kaydı: dosya no ve satırdaki ad; satır artık yoksa boş. */
  function rowTextOf(source, key) {
    for (const [table, column] of ROW_TABLES) {
      const row = source && key && has(table) ? store.get(`SELECT ${table === "records" ? "''" : "tab"} AS tab, values_json AS valuesJson FROM ${table} WHERE ${column} = ? AND case_key = ? LIMIT 1`, String(source), String(key)) : null;
      if (row) return rowLabel(String(key), String(rowNames([{ datasetKey: source, key, tab: row.tab, values: parseJson(row.valuesJson) || {} }])[0] || ""));
    }
    return "";
  }
  const minor = value => (value === undefined || value === null ? undefined : Number(value) / 100);
  /** İzin konusu: { kind, no, name, amount, date, reason }. Bulunamayan alan boş. */
  function subjectOf({ type, entityId, payload }) {
    const p = payload || {};
    const out = { kind: "", no: "", name: "", amount: undefined, date: "", reason: String(p.reason || "") };
    const amount = p.payable ?? p.amount ?? minor(p.amountMinor) ?? minor(p.grossMinor);
    if (Number.isFinite(Number(amount)) && amount !== null && amount !== "") out.amount = Number(amount);
    out.date = dayText(p.date || p.issueDate);
    if (type.startsWith("invoice.")) {
      const row = has("invoices") ? store.get("SELECT number, kind, party_json AS partyJson, account_id AS accountId, try_payable AS payable, issue_date AS date FROM invoices WHERE id = ?", entityId) : null;
      const deleted = row ? null : parseJson(trashOf(entityId, "invoices")?.payloadJson || "null", null)?.invoice;
      out.kind = INVOICE_KINDS[p.kind || row?.kind || deleted?.kind]?.label || "Fatura";
      out.no = String(p.number || row?.number || deleted?.number || "");
      out.name = p.accountName || parseJson(row?.partyJson || deleted?.party_json || "{}")?.name || nameOf("accounts", p.accountId || row?.accountId || deleted?.account_id);
      if (out.amount === undefined && (row || deleted)) out.amount = Number(row?.payable ?? deleted?.try_payable) || 0;
      out.date ||= dayText(row?.date || deleted?.issue_date);
    } else if (/^(offer|order)\./.test(type) && type !== "offer.settings.updated") {
      // Dövizli belgenin tutarı TL yazılmaz: adın yanında kendi para birimiyle.
      const row = has("trade_docs") ? store.get("SELECT number, party_json AS partyJson, payable_total AS payable, currency, issue_date AS date FROM trade_docs WHERE id = ?", entityId) : null;
      const currency = p.currency || row?.currency || "TRY";
      const total = Number(p.payable ?? row?.payable) || 0;
      out.kind = type.startsWith("order.") ? "Sipariş" : "Teklif";
      out.no = String(p.number || row?.number || "");
      out.name = p.name || parseJson(row?.partyJson || "{}")?.name || "";
      out.amount = currency === "TRY" ? total : undefined;
      if (currency !== "TRY") out.name = `${out.name} (${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(total)} ${currency})`.trim();
      out.date ||= dayText(row?.date);
    } else if (type.startsWith("plan.")) {
      out.kind = type.startsWith("plan.group.") ? "Taksit grubu" : type.startsWith("plan.item.") ? "Taksit" : type.startsWith("plan.entry.") || type === "plan.collected" || type === "plan.refunded" ? "Taksit tahsilatı" : "Taksit kartı";
      out.name = p.planName || p.name || nameOf("plans", p.planId || entityId) || p.title || "";
      if (out.amount === undefined && Number.isFinite(p.total)) out.amount = p.total;
      out.date ||= dayText(p.dueDate);
      if (p.receiptNo) out.no = `Makbuz ${p.receiptNo}`;
    } else if (type.startsWith("cheque.")) {
      const row = has("cheques") ? store.get("SELECT direction, instrument, serial_no AS serialNo, amount, account_id AS accountId, drawer, due_date AS dueDate FROM cheques WHERE id = ?", entityId) : null;
      const direction = DIRECTIONS[p.direction || row?.direction] || "";
      const instrument = INSTRUMENTS[p.instrument || row?.instrument] || "Çek / senet";
      out.kind = direction ? `${direction} ${instrument.toLocaleLowerCase("tr-TR")}` : instrument;
      out.no = String(p.serialNo || row?.serialNo || "");
      out.name = p.accountName || nameOf("accounts", p.accountId || row?.accountId) || row?.drawer || "";
      if (out.amount === undefined && row) out.amount = row.amount;
      out.date ||= dayText(p.dueDate || row?.dueDate);
    } else if (type.startsWith("stock.")) {
      out.kind = type.startsWith("stock.item.") ? "Stok ürünü" : "Stok hareketi";
      out.name = p.itemName || p.name || nameOf("stock_items", p.itemId || entityId);
    } else if (type.startsWith("account.") || type.startsWith("doubtful.")) {
      out.kind = type.startsWith("doubtful.") ? "Şüpheli alacak" : type.startsWith("account.entry.") || type.startsWith("account.opening.") ? "Cari hareketi" : "Cari";
      out.name = p.accountName || p.name || nameOf("accounts", p.accountId || entityId);
      if (p.receiptNo) out.no = `Makbuz ${p.receiptNo}`;
    } else if (type.startsWith("case.payment.")) {
      out.kind = "Tahsilat";
      out.name = p.caseTitle || trashOf(entityId, "payments")?.title || "";
    } else if (type.startsWith("cash.")) {
      out.kind = type.startsWith("cash.transfer.") ? "Kasa ile banka arasındaki aktarım" : "Kasa hareketi";
      out.name = String(p.description || "");
    } else if (type.startsWith("bank.")) {
      out.kind = type.startsWith("bank.account.") ? "Banka hesabı" : type.startsWith("bank.pos.") ? "POS" : type.startsWith("bank.plan.") ? "Planlı banka işlemi" : "Banka işlemi";
      out.name = String(p.label || p.name || "");
      out.no = String(p.no || p.eventNo || "");
      if (type === "bank.plan.cancelled" && has("bank_plans")) {
        const row = store.get("SELECT amount_minor AS amountMinor, description, planned_date AS day FROM bank_plans WHERE id = ?", entityId);
        if (row) Object.assign(out, { amount: row.amountMinor / 100, name: out.name || row.description, date: dayText(row.day) });
      }
      if (type.startsWith("bank.voucher.") && has("fin_events")) {
        const row = store.get("SELECT no, amount_minor AS amountMinor, description, date FROM fin_events WHERE id = ?", entityId);
        if (row) Object.assign(out, { no: out.no || String(row.no || ""), amount: out.amount ?? Math.abs(row.amountMinor) / 100, name: out.name || row.description, date: out.date || dayText(row.date) });
      }
    } else if (type.startsWith("source.row.")) {
      out.kind = "Tablo kaydı";
      out.name = String(p.name || rowTextOf(p.sourceName, p.caseKey) || p.caseKey || "");
    } else if (type.startsWith("source.") || type.startsWith("dataset.") || type.startsWith("free.")) {
      out.kind = type.startsWith("source.tab.") ? "Sekme" : type.startsWith("source.column.") || type.startsWith("free.column.") ? "Sütun" : type.startsWith("free.row.") ? "Serbest sayfa satırı" : type.startsWith("dataset.session.") || type.startsWith("free.sheet.") ? "Sayfa" : "Tablo";
      out.name = String(/^(source|free)\.column\./.test(type) ? p.column || p.name || "" : p.name || p.label || "");
    } else if (type.startsWith("case.")) {
      out.kind = type.startsWith("case.document.") ? "Belge" : type.startsWith("case.note.") ? "Not" : type.startsWith("case.phone.") ? "Telefon" : type.startsWith("case.lien.") ? "Haciz" : "Kayıt";
      // Not ve telefonun metni geçmiş satırına yazılmaz; belgenin adı ve kaydı yazılır.
      out.name = type.startsWith("case.document.") ? [p.name, p.caseTitle].filter(Boolean).join(" · ") : "";
    } else if (type.startsWith("user.")) {
      out.kind = "Kullanıcı";
      out.name = String(p.name || p.username || "");
    } else if (type.startsWith("role.")) {
      out.kind = "Rol";
      out.name = String(p.name || "");
    } else if (type.startsWith("staff.")) {
      out.kind = "Personel kartı"; // KVKK (2.4.4): ad ve değer geçmişe yazılmaz.
    } else if (type.startsWith("company.")) {
      out.kind = type === "company.reset" ? "Şirket verisi" : "Şirket";
      out.name = String([p.code, p.name].filter(Boolean).join(" · "));
      out.reason = "";
    } else if (type.startsWith("system.backup")) {
      out.kind = "Yedek";
      out.name = entityId;
    } else if (type === "tax.vat-offset.reversed") {
      out.kind = "KDV Mahsup Fişi";
      out.name = String(p.month || "");
    } else if (isDeletion(type, p)) {
      out.kind = { "mobile.device.revoked": "Mobil cihaz", "profile.sector.custom.deleted": "Sektör", "whatsapp.kvkk.erased": "Kişinin WhatsApp gönderim kayıtları" }[type] || "Kayıt";
      out.name = String(p.name || "");
    }
    out.name = String(out.name || "").replace(/\s+/g, " ").trim().slice(0, 160);
    return out;
  }

  /** Ayrıntı satırı: numara, ad, tutar, gün, neden, birlikte işlenen belge sayısı, bilgisayar; ardından türün kendi bilgileri. Boş parça yazılmaz. */
  function detailOf(event, { count = 0 } = {}) {
    const { type, payload = {} } = event;
    const parts = [];
    const money = /^(invoice|offer|order|account|doubtful|plan|cheque|stock|cash|bank|tax)\.|^case\.payment\./.test(type);
    if (type === "user.renamed" || (type === "user.updated" && (payload.previousName || payload.previousUsername))) {
      if (payload.previousName) parts.push(`Ad: "${payload.previousName}" → "${payload.name}"`);
      if (payload.previousUsername) parts.push(`Kullanıcı adı: ${payload.previousUsername} → ${payload.username}`);
      if (type === "user.renamed") return parts.join(" · ");
    }
    if (type === "user.deleted") parts.push(`${payload.name} (${payload.username})`, payload.openTasks ? `${payload.openTasks} açık görev${payload.reassignedTo ? ` → ${payload.reassignedTo}` : " kişide kaldı"}` : "");
    else if (type === "user.restored") parts.push(`${payload.name} (${payload.username})`);
    else if (type.startsWith("role.")) parts.push(payload.name || "", payload.permissions ? `${payload.permissions.length} yetki` : "");
    else if (count > 1) parts.push(`Aynı seferde ${togetherText(count, type, payload)}`, payload.batch?.size > count ? `${payload.batch.size} belge seçilmişti` : "");
    else if (money || type.startsWith("case.document.") || type.startsWith("source.row.")) {
      const subject = subjectOf(event);
      parts.push(subject.no || (type.startsWith("invoice.draft.") ? "Taslak" : ""), subject.name, subject.amount === undefined ? "" : moneyText(subject.amount), money ? subject.date : "");
    }
    if (type === "user.updated" && payload.grants) parts.push(`Kişiye özel: ${payload.grants.add?.length || 0} eklendi, ${payload.grants.remove?.length || 0} kaldırıldı`);
    if (payload.caseKey && !type.startsWith("case.payment.") && !parts.some(part => String(part ?? "").split(" · ").includes(payload.caseKey))) parts.push(`Kayıt ${payload.caseKey}`);
    if (payload.field) parts.push(`${payload.field}: "${payload.previousValue ?? ""}" → "${payload.value ?? ""}"`);
    if (type.startsWith("user.") && !["user.deleted", "user.restored"].includes(type) && payload.username && !payload.previousUsername) parts.push(`${payload.username}${payload.role ? ` (${roleName(payload.role)})` : ""}`);
    else if (!payload.username && payload.role && type === "user.updated") parts.push(`Rol: ${roleName(payload.role)}${payload.active === false ? " · pasif" : ""}`);
    if (payload.fileName) parts.push(`${payload.fileName} · ${payload.rows} kayıt`);
    if (type === "dataset.imported") {
      const modes = { initial: "ilk yükleme", merge: "devamı olarak", replace: "yerine koyarak" };
      parts.push(`${payload.label || ""} · ${modes[payload.mode] || payload.mode} · ${payload.rows} kayıt (${payload.added || 0} yeni, ${payload.updated || 0} güncellendi${payload.removed ? `, ${payload.removed} kaldırıldı` : ""})`);
    }
    if (type === "dataset.removed") parts.push(`${payload.removed} kayıt`);
    if (type === "dataset.session.deleted") parts.push(payload.rows ? `${payload.rows} kayıt` : "");
    if (type.startsWith("dataset.bonds.")) {
      const names = [...new Set((payload.moves || payload.unmatched || []).map(item => item.name).filter(Boolean))];
      parts.push(`${payload.count} kayıt${names.length ? `: ${names.slice(0, 12).join(", ")}${names.length > 12 ? "…" : ""}` : ""}`);
    }
    if (type === "profile.sector") parts.push(`${payload.name}${payload.source === "confirmed" ? " (analiz önerisi onaylandı)" : ""}`);
    else if (type === "profile.label") parts.push(`${payload.name}: "${payload.previous || "varsayılan"}" → "${payload.value || "varsayılan"}"`);
    else if (/^(source\.tab|source\.column|free|dataset\.session|profile\.sector\.custom|mobile\.device|company)\./.test(type) && type !== "company.reset") {
      const subject = subjectOf(event);
      parts.push(subject.name, payload.column && payload.column !== subject.name ? payload.column : "");
    }
    // Başka şirketin sıfırlanması ve geri yüklenmesi de 001'in geçmişinde durur: hangi şirket olduğu yazılır.
    const other = companyOf(event);
    if (other && other !== companyCode) parts.push(`${other} şirketi`);
    if (type === "company.reset") parts.push(payload.mode === "all" ? "Tümünü Sıfırla" : "Tüm Hareketleri Sil");
    if (type.startsWith("dataset.missing.")) parts.push(`${payload.rows} kayıt`);
    if (payload.title && !type.startsWith("case.")) parts.push(payload.title);
    // 2.5.8 ET-19: şüpheliye alınırken aynı gün önce girilmiş tahsilata program işaret koyar (lib/bank/doubtful.mjs take).
    if (type === "doubtful.take" && payload.normalEntries?.length) parts.push(`Aynı gün önce girilen tahsilat (${payload.normalEntries.map(row => moneyText(row.amount)).join(", ")}) Normal Cari Hesaba İşlendi`);
    if (type === "account.entry.updated" && typeof payload.normalAuto === "boolean") parts.push(payload.normalAuto ? "Normal Cari Hesaba İşlendi" : "Şüpheli alacaktan düşüldü");
    if (payload.recipient) parts.push(`Alıcı: ${payload.recipient}`);
    if (payload.key && type.startsWith("settings.")) parts.push(payload.key);
    if (type.startsWith("system.backup") && !String(event.entityId).startsWith("backup")) parts.push(String(event.entityId || ""));
    if (type === "accounting.book_type.updated") parts.push(`${bookTypeLabel(payload.from)} → ${bookTypeLabel(payload.to)}`);
    if (/^ledger\.period\./.test(type)) parts.push(payload.lockedUntil ? `${dayText(payload.lockedUntil)} ve öncesi` : payload.previous ? `önceki kilit ${dayText(payload.previous)}` : "");
    if (money && payload.reason && typeof payload.reason === "string" && isDeletion(type, payload)) parts.push(reasonText(type, payload.reason));
    if (payload.ip) parts.push(payload.ip === "uzak" ? "uzaktan bağlanan cihaz" : `IP ${payload.ip}`);
    if (type.startsWith("staff.") && Array.isArray(payload.fields) && payload.fields.length) parts.push(`Alanlar: ${payload.fields.join(", ")}`);
    return [...new Set(parts.map(part => String(part ?? "").trim()).filter(Boolean))].join(" · ");
  }

  /** Sıfırlama ve geri yükleme izinin şirketi; yazılmamışsa boş (dosyanın kendi şirketi). */
  const companyOf = ({ type, payload }) => String((type === "company.reset" ? payload.code : type.startsWith("system.backup_restore") ? payload.company : "") || "");
  const VERBS = [[/\.cancelled$/, "iptal edildi"], [/\.reversed$/, "ters kaydedildi"], [/^company\.reset$/, "sıfırlandı"], [/^system\.backup_restore/, "geri yüklendi"], [/\.undone$/, "geri alındı"], [/\.removed$/, "kaldırıldı"]];
  const verbOf = (type, payload) => (closesPlan(type, payload) ? "kapatıldı" : type === "bank.plan.cancelled" ? "silindi" : VERBS.find(([pattern]) => pattern.test(type))?.[1] || "silindi");
  const placeText = ip => (!ip || ip === "unknown" ? "" : ip === "uzak" ? "uzaktan bağlanan cihazdan" : ip === "127.0.0.1" ? "sunucu bilgisayarından" : `${ip} adresli bilgisayardan`);
  const subjectText = subject => {
    const inside = [subject.no ? subject.name : "", subject.amount === undefined ? "" : moneyText(subject.amount)].filter(Boolean).join(", ");
    const head = subject.no || [subject.kind, subject.name].filter(Boolean).join(" ") || "Kayıt";
    return `${head}${inside ? ` (${inside})` : ""}`;
  };
  // "3 belgeyle birlikte" iki türlü okunuyordu (3 mü, 4 mü): toplu işlemin sayısı her yerde toplam olarak yazılır.
  const togetherText = (count, type, payload) => `toplam ${count} belge ${verbOf(type, payload)}`;
  /** Silme izinin tek cümlesi: "SAT… (cari, tutar) 26.12.2026 14.32'de <kullanıcı> tarafından <bilgisayar>dan silindi; aynı seferde toplam 12 belge silindi." Bilinmeyen parça yazılmaz. */
  function sentenceOf(event, { count = null } = {}) {
    const { day, time } = stampOf(event.createdAt);
    const together = count ?? togetherOf(event);
    const from = placeText(event.payload?.ip);
    return `${subjectText(subjectOf(event))} ${day} ${atTime(time)} ${event.actorName} tarafından${from ? ` ${from}` : ""} ${verbOf(event.type, event.payload)}${together > 1 ? `; aynı seferde ${togetherText(together, event.type, event.payload)}` : ""}.`;
  }

  const view = (event, batches) => {
    const batch = event.payload?.batch;
    const members = batches.get(batch?.id) || [];
    const count = members.length;
    const total = count > 1 ? members.reduce((sum, item) => sum + (Number(item.payload.payable) || 0), 0) : 0;
    const payload = event.type === "accounting.book_type.updated" ? { ...event.payload, fromLabel: bookTypeLabel(event.payload.from), toLabel: bookTypeLabel(event.payload.to) } : event.payload;
    return {
      ...event, payload,
      label: count > 1 ? (event.type === "invoice.cancelled" ? "Faturaları birlikte iptal etti" : "Faturaları birlikte sildi") : auditLabel(event.type, event.payload),
      detail: [detailOf(event, { count }), count > 1 ? `toplam ${moneyText(total)}` : ""].filter(Boolean).join(" · "),
      ...(isDeletion(event.type, event.payload) ? { deletion: true } : {}),
      ...(count > 1 ? { batch: { id: batch.id, count } } : {}),
    };
  };

  /** Süzülmüş sayfa: { rows, total, page, pages, size }. */
  function page(query = {}) {
    const size = AUDIT_PAGE_SIZES.includes(Number(query.size)) ? Number(query.size) : AUDIT_PAGE_SIZES[0];
    const wanted = Math.min(PAGE_MAX, Math.max(1, Math.floor(Number(query.page)) || 1));
    let data = select(query, { limit: size, offset: (wanted - 1) * size });
    const pages = Math.max(1, Math.ceil(data.total / size));
    // Süzgeç daraldıysa istenen sayfa artık yoktur: son sayfa verilir.
    if (wanted > pages) data = select(query, { limit: size, offset: (pages - 1) * size });
    const batches = batchesOf([...new Set(data.rows.map(row => row.payload.batch?.id).filter(Boolean))]);
    return { rows: data.rows.map(row => view(row, batches)), total: data.total, page: Math.min(wanted, pages), pages, size };
  }
  /** Bütün satırlar (Excel, Destek Dosyası): birlikte silinenler ayrı ayrı. */
  function all(query = {}, limit = AUDIT_EXPORT_MAX) {
    const where = whereOf(query);
    const total = store.get(`SELECT COUNT(*) AS n FROM audit_events WHERE ${where.sql}`, ...where.args).n;
    return { total, rows: store.all(`SELECT ${COLUMNS} FROM audit_events WHERE ${where.sql} ORDER BY created_at DESC, rowid DESC LIMIT ?`, ...where.args, limit).map(rowOf) };
  }
  /** Dosyalarda (Excel, Destek Dosyası) belge başına satır yazılır: satırın toplu işleminin sözü, sayı süzgeçten değil işlemin bütününden; tek işlemde "". */
  function togetherNotes(rows) {
    if (!rows.some(row => row.payload.batch?.id)) return () => "";
    const counts = new Map(store.all(`SELECT json_extract(payload_json, '$.batch.id') AS id, COUNT(*) AS n FROM audit_events WHERE ${BATCHED} AND NOT ${WITH_DELETE} GROUP BY 1`).map(row => [row.id, row.n]));
    return ({ type, payload }) => (counts.get(payload.batch?.id) > 1 ? `Aynı seferde ${togetherText(counts.get(payload.batch.id), type, payload)}` : "");
  }
  const batch = id => batchRows(id).map(event => ({ ...event, label: auditLabel(event.type, event.payload), detail: detailOf(event) }));
  /** Geçmişte izi olan kişiler (silinmiş kullanıcı dahil; son görünen adıyla). */
  function people() {
    return store
      .all("SELECT actor_id AS id, (SELECT x.actor_name FROM audit_events x WHERE x.actor_id = a.actor_id ORDER BY x.created_at DESC LIMIT 1) AS name FROM (SELECT DISTINCT actor_id FROM audit_events) a")
      .map(row => (row.id === "anonymous" ? { id: row.id, name: "Tanınmayan Giriş" } : row))
      .sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }

  // ---------- "Kaydım nerede?" ----------
  // Programda duran kayıtlar: silinmemişse neden görünmediği (iptal edilmiş, taslakta, kapatılmış, pasif) söylenir. Personel kartı burada yoktur: adı bu ekrana hiç yazılmaz (KVKK, 2.4.4).
  // party: carisi olan satır (cari adıyla da bulunur, yanıtta yazılır); owner: üst kaydın adı (kart, ürün).
  const LIVE = [
    { table: "invoices", kind: "Fatura", text: ["number", "paper_no", PARTY_NAME], amounts: ["try_payable", "payable_total"], days: ["issue_date"] },
    { table: "accounts", kind: "Cari", text: ["name", "ref_no"], open: "deleted_at IS NULL", name: row => row.name },
    { table: "plans", kind: "Taksit kartı", text: ["name", "ref_no"], amounts: ["total"], days: ["registered_on"], open: "deleted_at IS NULL", name: row => row.name, amount: row => row.total },
    { table: "cheques", kind: "Çek / senet", text: ["serial_no", "drawer"], amounts: ["amount"], days: ["issue_date", "due_date"], open: "deleted_at IS NULL", name: row => row.serial_no, amount: row => row.amount, party: true },
    { table: "payments", kind: "Tahsilat", text: ["case_title", "note"], amounts: ["amount"], days: ["date"], name: row => row.case_title, amount: row => row.amount },
    { table: "cash_entries", kind: "Kasa hareketi", text: ["description"], amounts: ["amount"], days: ["date"], name: row => row.description, amount: row => row.amount },
    { table: "stock_items", kind: "Stok ürünü", text: ["name", "code"], open: "deleted_at IS NULL", name: row => row.name },
    { table: "bank_accounts", kind: "Banka hesabı", text: ["bank_name", "name", "iban"], open: "deleted_at IS NULL", name: row => [row.bank_name, row.name].filter(Boolean).join(" · ") },
    // Yalnız Banka penceresinden girilen fiş: cari, Kasa ve çekten doğan banka satırı kendi kaydıyla bulunur; ters kaydedilenin yanıtı silme izindedir.
    { table: "fin_events", kind: "Banka işlemi", text: ["no", "description", "counter_name"], amounts: ["amount_minor / 100.0"], days: ["date"], open: "status = 'active' AND reversal_of = '' AND src_table = ''", name: row => [row.no, row.description].filter(Boolean).join(" "), amount: row => row.amount_minor / 100 },
    { table: "bank_plans", kind: "Planlı banka işlemi", text: ["description"], amounts: ["amount_minor / 100.0"], days: ["planned_date"], open: "status = 'planned'", name: row => row.description, amount: row => row.amount_minor / 100 },
    { table: "case_documents", kind: "Belge", text: ["name", "case_title"], open: "deleted_at IS NULL", name: row => [row.name, row.case_title].filter(Boolean).join(" · ") },
    { table: "free_sheets", kind: "Serbest sayfa", text: ["name"], open: "deleted_at IS NULL", name: row => row.name },
    { table: "users", kind: "Kullanıcı", text: ["display_name", "username"], open: "deleted_at IS NULL", name: row => row.display_name },
    // Bir belgenin yazdığı satırlar belgelerden SONRA aranır. parents: [üst tablo, satırdaki kimlik alanı, satırın source değeri]; üst belgesi aynı yanıtta söylenen satır yeniden yazılmaz.
    { table: "stock_moves", kind: "Stok hareketi", text: ["note"], amounts: ["amount"], days: ["date"], owner: ["stock_items", "item_id"], amount: row => row.amount, parents: [["invoices", "invoice_id"]] },
    { table: "account_entries", kind: "Cari hareketi", text: ["note"], amounts: ["amount"], days: ["date"], amount: row => row.amount, party: true, parents: [["invoices", "source_id", "invoice"], ["cheques", "source_id", "cheque"], ["stock_moves", "source_id", "stock"], ["fin_events", "source_id", "bank"]] },
    { table: "plan_entries", kind: "Taksit tahsilatı", text: ["note"], amounts: ["amount"], days: ["date"], owner: ["plans", "plan_id"], amount: row => row.amount, parents: [["cheques", "cheque_id"], ["plans", "plan_id"]] },
    { table: "plan_items", kind: "Taksit", text: ["note"], amounts: ["amount"], days: ["due_date"], owner: ["plans", "plan_id"], amount: row => row.amount, parents: [["plans", "plan_id"]] },
    { table: "trade_docs", kind: "Teklif / sipariş", text: ["number", PARTY_NAME], amounts: ["payable_total"], days: ["issue_date"], open: "deleted_at IS NULL", name: row => [row.number, parseJson(row.party_json)?.name].filter(Boolean).join(" · ") },
  ];
  const INVOICE_BORN = ["cheques", "plans"]; // faturadan doğan çek ve taksit kartı (invoice_id): satırları faturanın da satırıdır
  const LIVE_MAX = 5; // tür başına okunan satır ve yanıttaki silme sayısı
  const LIVE_SHOWN = 8;
  /** Üst belgesi bu yanıtta söylenmiş satırlar dışarıda: { sql, args }. Yalnız söylenenler elenir; satır tek başına bulunduysa (ör. peşin tutarıyla arama) yazılır. */
  function notUnder(parents, answered) {
    const parts = [];
    const args = [];
    const invoices = answered.get("invoices") || [];
    for (const [table, column, source] of parents) {
      const under = [];
      if (answered.get(table)?.length) {
        under.push(`${column} IN (SELECT value FROM json_each(?))`);
        args.push(JSON.stringify(answered.get(table)));
      }
      if (INVOICE_BORN.includes(table) && invoices.length && has(table)) {
        under.push(`${column} IN (SELECT id FROM ${table} WHERE invoice_id IN (SELECT value FROM json_each(?)))`);
        args.push(JSON.stringify(invoices));
      }
      if (under.length) parts.push(`(${source ? `source = '${source}' AND ` : ""}(${under.join(" OR ")}))`);
    }
    return { sql: parts.length ? `COALESCE(${parts.join(" OR ")}, 0) = 0` : "1", args };
  }
  /** Satırın üst belgesi: "Satış Faturası SAT… belgesinin satırıdır."; belge görülemiyorsa ya da satırın kendisi zaten söylüyorsa (kartın adı) boş. */
  function parentSentence(spec, row) {
    for (const [table, column, source] of spec.parents || []) {
      if ((source && row.source !== source) || !row[column] || !has(table)) continue;
      const parent = store.get(`SELECT * FROM ${table} WHERE id = ?`, row[column]);
      if (!parent) continue;
      if (table === "plans") return parent.invoice_id && has("invoices") ? invoiceParent(store.get("SELECT * FROM invoices WHERE id = ?", parent.invoice_id)) : "";
      if (table === "invoices") return invoiceParent(parent);
      if (table === "cheques") return ` ${[INSTRUMENTS[parent.instrument] || "Çek / senet", parent.serial_no].filter(Boolean).join(" ")} belgesinin satırıdır.`;
      return ` ${table === "fin_events" ? `Banka işlemi ${parent.no}` : liveText(LIVE.find(item => item.table === table), parent)} kaydının satırıdır.`;
    }
    return "";
  }
  const invoiceParent = invoice => (invoice ? ` ${invoice.number ? `${INVOICE_KINDS[invoice.kind]?.label || "Fatura"} ${invoice.number}` : invoiceText(invoice)} belgesinin satırıdır.` : "");
  // Silinen taksit kartının taksit ve tahsilat satırları tabloda durur ama programda görünmez: "kayıtlı" denmez, kartın silinişi söylenir (kart başına bir kez).
  const ON_DELETED_PLAN = "plan_id IN (SELECT id FROM plans WHERE deleted_at IS NOT NULL)";
  function deletedPlanSentence(spec, row) {
    const trace = store.get(`SELECT ${COLUMNS} FROM audit_events WHERE entity_id = ? AND type = 'plan.deleted' ORDER BY rowid DESC LIMIT 1`, row.plan_id);
    return { state: "deleted", ...(trace ? { eventId: trace.id } : {}), text: `${liveText(spec, row)} kartıyla birlikte silindi${trace ? `: ${sentenceOf(rowOf(trace))}` : "."}` };
  }
  /** { rows, more }: more, bir türde sınırdan çok kayıt var. said: yanıtı silme izinden zaten verilmiş kayıtların kimlikleri. */
  function liveRows(terms, said = new Set(), q = "") {
    const out = [];
    const answered = new Map();
    const gonePlans = new Set(said);
    let more = false;
    for (const spec of LIVE) {
      if (!has(spec.table)) continue;
      const args = [];
      const wheres = terms.map(term => {
        const day = dayOf(term);
        const amount = day ? null : amountOf(term);
        const parts = [];
        const add = (sql, value) => {
          parts.push(sql);
          args.push(value);
        };
        for (const column of day ? spec.days || [] : []) add(`${column} = ?`, day);
        if (!day) for (const column of spec.text) add(`${column} GLOB ?`, globOf(term));
        if (amount !== null) for (const column of spec.amounts || []) add(`ABS(${column} - ?) < 0.005`, amount);
        if (spec.party && !day && has("accounts")) add("account_id IN (SELECT id FROM accounts WHERE name GLOB ?)", globOf(term));
        return parts.length ? `(${parts.join(" OR ")})` : "0";
      });
      const free = notUnder(spec.parents || [], answered);
      const ofPlan = spec.owner?.[0] === "plans" && has("plans");
      const rows = store.all(`SELECT * FROM ${spec.table} WHERE ${[...(spec.open ? [spec.open] : []), ...(ofPlan ? [`NOT ${ON_DELETED_PLAN}`] : []), ...wheres, free.sql].join(" AND ")} ORDER BY rowid DESC LIMIT ${LIVE_MAX + 1}`, ...args, ...free.args);
      if (rows.length > LIVE_MAX) more = Boolean(rows.pop());
      answered.set(spec.table, rows.map(row => row.id));
      for (const row of rows) out.push(liveSentence({ spec, row }));
      if (!ofPlan) continue;
      const gone = store.all(`SELECT *, MAX(rowid) AS last FROM ${spec.table} WHERE ${[ON_DELETED_PLAN, ...wheres].join(" AND ")} GROUP BY plan_id ORDER BY last DESC LIMIT ${LIVE_MAX + 1}`, ...args).filter(row => !gonePlans.has(row.plan_id));
      if (gone.length > LIVE_MAX) more = Boolean(gone.pop());
      for (const row of gone) {
        gonePlans.add(row.plan_id);
        out.push(deletedPlanSentence(spec, row));
      }
    }
    const loose = [caseRows(terms, q), freeRows(terms)];
    return { rows: [...out, ...tableRows(terms), ...loose.flatMap(item => item.rows)], more: more || loose.some(item => item.more) };
  }
  // Kayda bağlı satırlar: kaydı gören herkes kartında görür (ayrı yetkisi yoktur). Yanıtta yalnız hangi kayıtta durduğu yazar; notun metni ve telefon yazılmaz.
  const HISTORY = "kartının İşlem Geçmişi'nde duruyor";
  const CASE_ROWS = [
    { table: "notes", kind: "not", column: "note", place: HISTORY },
    { table: "case_notes", kind: "görüşme notu", column: "note", id: "''", place: "kartında duruyor" },
    { table: "phones", kind: "telefon", column: "phone", phone: true, place: HISTORY },
    { table: "liens", kind: "haciz", column: "title", days: ["placed_at", "expires_at"], place: HISTORY },
  ];
  const CASE_SCAN = 200; // tür başına bakılan satır: kartta görünmeyenler sınırı doldurmasın
  // Telefon yazıldığı gibi saklanır: "+90 532 …", "0532 …" ve "532…" aynı numaradır; yalnız hanelerine bakılır. Yedi haneden kısası tutar ya da dosya no da olabilir.
  const phoneDigits = q => {
    const digits = /^[\d\s().+-]+$/.test(q) && !dayOf(q.trim()) ? q.replace(/\D/g, "") : "";
    const bare = digits.replace(/^(?:00)?90(?=\d{10}$)|^0+/, ""); // "0001234" çek numarasıdır: sıfırsız hali sayılır
    return bare.length < (q.includes(".") ? 10 : 7) ? "" : bare; // noktalı kısa sayı tutardır
  };
  const DIGITS = column => `replace(replace(replace(replace(replace(replace(${column}, ' ', ''), '-', ''), '(', ''), ')', ''), '.', ''), '+', '')`;
  function caseRows(terms, q) {
    const rows = [];
    let more = false;
    if (!cardOf) return { rows, more };
    const phone = phoneDigits(String(q || ""));
    for (const spec of CASE_ROWS) {
      if (!has(spec.table) || (spec.phone && !phone)) continue;
      const parts = spec.phone
        ? [[`instr(${DIGITS(spec.column)}, ?) > 0`, phone]]
        : terms.flatMap(term => {
            const day = dayOf(term);
            if (!day) return [[`${spec.column} GLOB ?`, globOf(term)]];
            return spec.days ? [[`(${spec.days.map(column => `substr(${column}, 1, 10) = ?`).join(" OR ")})`, ...spec.days.map(() => day)]] : [["0"]];
          });
      const list = store.all(`SELECT ${spec.id || "id"} AS id, case_key AS key FROM ${spec.table} WHERE ${parts.map(([sql]) => sql).join(" AND ")} ORDER BY rowid DESC LIMIT ${CASE_SCAN + 1}`, ...parts.flatMap(([, ...values]) => values));
      if (list.length > CASE_SCAN) more = true; // bakılmayan satır var
      const said = new Set();
      for (const item of list.slice(0, CASE_SCAN)) {
        const card = cardOf(item);
        if (!card) continue;
        const no = /^(?:satir:|case-)/.test(card.key) ? "" : card.key;
        const name = card.record ? String(rowNames([card.record])[0] || "") : "";
        const label = card.record ? (no ? rowLabel(no, name) : name) : no && `${no} numaralı`;
        const text = `${label ? `${label} ${card.record ? "kaydındaki" : "kayıttaki"}` : "Adı yazılmamış kayıttaki"} ${spec.kind} silinmedi; ${spec.place}${card.record ? "" : " (kime ait olduğu belli değil)"}.`;
        if (said.has(text)) continue;
        if (said.size === LIVE_MAX) {
          more = true;
          break;
        }
        said.add(text);
        rows.push({ state: "live", text });
      }
    }
    return { rows, more };
  }
  /** Serbest sayfanın satırı: sözcüklerin hepsi satırın hücrelerinde. Formülün kendisinde aranmaz. Silinen satır ve silinen sayfa Silinenler'dedir. */
  function freeRows(terms) {
    if (!has("free_rows")) return { rows: [], more: false };
    const found = store.all(
      `SELECT r.id, r.position, s.name, s.columns_json AS columns FROM free_rows r JOIN free_sheets s ON s.id = r.sheet_id AND s.deleted_at IS NULL
       WHERE ${terms.map(() => "r.id IN (SELECT row_id FROM free_cells WHERE raw GLOB ? AND raw NOT GLOB '=*')").join(" AND ")} ORDER BY r.rowid DESC LIMIT ${LIVE_MAX + 1}`,
      ...terms.map(globOf),
    );
    const more = found.length > LIVE_MAX;
    const rows = found.slice(0, LIVE_MAX).map(row => {
      const cells = new Map(store.all("SELECT col_id AS col, raw FROM free_cells WHERE row_id = ?", row.id).map(cell => [cell.col, cell.raw]));
      const filled = (parseJson(row.columns) || []).map(column => String(cells.get(column.id) || "").trim()).filter(raw => raw && !raw.startsWith("="));
      return { state: "live", text: `Serbest sayfa satırı ${row.name} · ${row.position + 1}. satır${filled.length ? ` (${filled.slice(0, 3).join(" · ").slice(0, 160)})` : ""} silinmedi; sayfada duruyor.` };
    });
    return { rows, more };
  }
  /** Tablo kaydı (dosyadan gelen ve programda eklenen): dosya no, satırın değerleri ve elle düzeltilmiş hücreler; "Kaydı Sil" ile silinen satırın yanıtı silme izindedir, silinen sekmedeki satırda sekme söylenir. */
  function tableRows(terms) {
    if (!has("dataset_rows") || !has("records")) return [];
    const args = [];
    const wheres = terms.map(term => {
      args.push(globOf(term), globOf(JSON.stringify(term).slice(1, -1)), globOf(term));
      return "(r.case_key GLOB ? OR r.values_json GLOB ? OR r.case_key IN (SELECT o.case_key FROM overrides o WHERE o.source_name = r.dataset_key AND o.value GLOB ?))";
    });
    const rows = store.all(
      `SELECT r.dataset_key AS datasetKey, r.case_key AS key, r.tab, r.values_json AS valuesJson, r.loaded FROM (
         SELECT dataset_key, case_key, tab, values_json, 1 AS loaded, rowid AS seq FROM dataset_rows
         UNION ALL SELECT n.source_name, n.case_key, COALESCE(json_extract(n.values_json, '$.__sheet'), ''), n.values_json, EXISTS (SELECT 1 FROM dataset_rows d WHERE d.dataset_key = n.source_name), n.rowid FROM records n
           WHERE NOT EXISTS (SELECT 1 FROM dataset_rows d WHERE d.dataset_key = n.source_name AND d.case_key = n.case_key)) r
       WHERE ${wheres.join(" AND ")} AND NOT EXISTS (SELECT 1 FROM deleted_records x WHERE x.source_name = r.dataset_key AND x.case_key = r.case_key) ORDER BY r.seq DESC LIMIT ${LIVE_MAX + 1}`,
      ...args,
    ).map(({ valuesJson, ...row }) => ({ ...row, values: parseJson(valuesJson) || {} }));
    if (!rows.length) return [];
    const names = rowNames(rows);
    const hidden = hiddenTabs();
    return rows.map((row, index) => {
      const text = `Tablo kaydı ${rowLabel(row.key, names[index] || "")}`;
      if (!row.loaded) return { state: "hidden", text: `${text} silinmedi; bulunduğu tablonun verisi kaldırılmış.` };
      const gone = hidden.find(tab => tab.datasetKey === row.datasetKey && (tab.original === row.tab || row.tab.startsWith(`${tab.original} › `)));
      return gone ? { state: "hidden", text: `${text} silinmedi; bulunduğu ${gone.name || gone.original} sekmesi silinmiş, Silinenler'den geri yüklenir.` } : { state: "live", text: `${text} silinmedi; tabloda duruyor.` };
    });
  }
  // Toplu işlemde cümlenin sonu öbür belgeleri de sayar: ardından gelen söz hangi belgeyse adıyla ("bu belge") başlar.
  const cancelledSentence = event => {
    const count = togetherOf(event);
    const text = sentenceOf(event, { count });
    return { state: "cancelled", text: count > 1 ? `${text} Bu belge silinmedi, Faturalar › İptal Edilenler sekmesinde duruyor.` : `${text.replace(/\.$/, "")}; silinmedi, Faturalar › İptal Edilenler sekmesinde duruyor.` };
  };
  const invoiceText = row => `${row.number || INVOICE_KINDS[row.kind]?.label || "Fatura"} (${[parseJson(row.party_json)?.name, moneyText(row.try_payable)].filter(Boolean).join(", ")})`;
  function liveText(spec, row) {
    const party = spec.party ? nameOf("accounts", row.account_id) : spec.owner ? nameOf(spec.owner[0], row[spec.owner[1]]) : "";
    const day = dayText(row.date || row.due_date || row.planned_date || "");
    return `${[spec.kind, spec.name?.(row)].filter(Boolean).join(" ")}${party || spec.amount ? ` (${[party, spec.amount ? moneyText(spec.amount(row)) : "", day].filter(Boolean).join(", ")})` : ""}`;
  }
  function liveSentence({ spec, row }) {
    if (spec.table === "invoices") {
      const text = invoiceText(row);
      if (row.status === "draft") return { state: "draft", text: `${text} silinmedi; kaydedilmemiş taslak olarak duruyor (Faturalar › Taslaklar).` };
      if (row.status === "cancelled") {
        const trace = store.get(`SELECT ${COLUMNS} FROM audit_events WHERE entity_id = ? AND type = 'invoice.cancelled' ORDER BY rowid DESC LIMIT 1`, row.id);
        if (trace) return cancelledSentence(rowOf(trace));
        return { state: "cancelled", text: `${text} ${[stampOf(row.cancelled_at).day, store.get("SELECT display_name AS name FROM users WHERE id = ?", row.cancelled_by || "")?.name].filter(Boolean).join(", ")} iptal edildi; silinmedi, Faturalar › İptal Edilenler sekmesinde duruyor.` };
      }
      return { state: "live", text: `${text} silinmedi; ${dayText(row.issue_date)} tarihiyle kayıtlı.` };
    }
    const text = liveText(spec, row);
    if (spec.table === "plans" && row.status === "closed") return { state: "closed", text: `${text} silinmedi; kart kapatılmış.` };
    if (spec.table === "accounts" && row.status && row.status !== "active") return { state: "passive", text: `${text} silinmedi; cari pasif durumda.` };
    if (spec.table === "bank_accounts" && row.status !== "active") return { state: "passive", text: `${text} silinmedi; hesap pasif durumda.` };
    if (spec.table === "users" && !row.active) return { state: "passive", text: `${text} silinmedi; hesap pasif durumda.` };
    // Ürün silinince hareketleri silinmez; raporlarda kalır.
    const orphan = spec.table === "stock_moves" && has("stock_items") && store.get("SELECT 1 AS found FROM stock_items WHERE id = ? AND deleted_at IS NOT NULL", row.item_id);
    return { state: "live", text: `${text} silinmedi; kayıtlı${orphan ? ", ürünü silinmiş" : ""}.${parentSentence(spec, row)}` };
  }
  /** Silmeden SONRAKİ ilk geri yükleme izi. Tablo kaydının silme izi silme kimliğiyle, geri yükleme izi dosya no ile yazılır; sütun ve serbest sayfa satırında kimlik ortaktır, sekme / satır da tutmalıdır. */
  function restoreOf({ seq, type, entityId, payload: p }) {
    // Serbest sayfanın sayfa, satır ve sütun izleri aynı (sayfa) kimliğindedir: tür de aynı olmalı.
    const kind = type.startsWith("free.") || type === "source.row.deleted" ? type.replace(/\.deleted$/, ".restored") : "%.restored";
    const restored = store.all(`SELECT ${COLUMNS} FROM audit_events WHERE entity_id = ? AND type LIKE ? AND rowid > ? ORDER BY rowid LIMIT 50`, type === "source.row.deleted" ? String(p.caseKey || "") : entityId, kind, seq).map(rowOf);
    const keys = { "source.row.deleted": ["sourceName"], "source.column.hidden": ["tab"], "invoice.offset.removed": ["offsetId"], "free.row.deleted": ["row"], "free.column.deleted": ["column"] }[type] || [];
    return restored.find(({ payload }) => keys.every(key => payload[key] === p[key])) || null;
  }
  /** Bulunamayan kaydı açıklayan son sıfırlama / yedekten geri yükleme (geçmişin kendisi de o anda silinmiş ya da yedektekine dönmüştür). Başka şirketin izi (001'in dosyasında durur) sayılmaz. */
  function lostSentence() {
    const ours = event => !companyCode || [companyCode, ""].includes(companyOf(event));
    const event = store.all(`SELECT ${COLUMNS} FROM audit_events WHERE type IN ('company.reset', 'system.backup_restored') ORDER BY rowid DESC LIMIT 20`).map(rowOf).find(ours);
    if (!event) return "";
    const { day, time } = stampOf(event.createdAt);
    return event.type === "company.reset"
      ? `Şirket verisi ${day} ${atTime(time)} ${event.actorName} tarafından sıfırlandı; ondan önceki kayıtlar ve silme izleri bu dosyada yoktur, o günden önceki yedekte aranır.`
      : `Şirket verisi ${day} ${atTime(time)} ${event.actorName} tarafından yedekten geri yüklendi; yedek alındıktan sonra girilen kayıtlar ve silme izleri bu dosyada yoktur.`;
  }
  /** Aranan kaydın yanıtı: silinmişse kim, ne zaman, nereden; duruyorsa durumu; izi yoksa öyle yazılır ("silinmiş" denmez). */
  function whereIs(q) {
    const terms = termsOf(q);
    if (!terms.length) return { answers: [], found: false };
    const answers = [];
    const query = whereOf({ type: DELETIONS_FILTER, q });
    // Duran belgenin iptal izi silme değildir: yanıtı aşağıda, belgenin kendisinden. Eleme SQL'dedir; sayfa sınırı elenenlerle dolup silmeyi gizlemez.
    const standing = store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'invoices'") ? "(type = 'invoice.cancelled' AND EXISTS (SELECT 1 FROM invoices i WHERE i.id = audit_events.entity_id))" : "0";
    const events = (extra, limit) => store.all(`SELECT ${COLUMNS} FROM audit_events WHERE ${query.sql} AND ${extra} ORDER BY created_at DESC, rowid DESC LIMIT ${limit}`, ...query.args).map(row => ({ ...rowOf(row), seq: row.seq }));
    const deleted = events(`NOT ${standing}`, LIVE_MAX + 1);
    for (const event of deleted.slice(0, LIVE_MAX)) {
      const back = restoreOf(event);
      const at = back ? stampOf(back.createdAt) : null;
      const count = togetherOf(event);
      answers.push({ state: "deleted", eventId: event.id, text: `${sentenceOf(event, { count })}${back ? `${count > 1 ? " Bu belge" : ""} ${at.day} ${atTime(at.time)} ${back.actorName} tarafından Silinenler'den geri yüklendi.` : ""}` });
    }
    if (deleted.length > LIVE_MAX) answers.push({ state: "more", text: "Bu aramaya uyan başka silme de var; hepsi aşağıdaki listede (İşlem Türü: Silmeler)." });
    // Faturaları göremeyen kullanıcıya duran belgenin iptali yalnız izinden söylenir.
    const found = liveRows(terms, new Set(deleted.map(event => event.entityId)), q);
    const live = [...(has("invoices") ? [] : events(standing, LIVE_MAX + 1).map(cancelledSentence)), ...found.rows];
    answers.push(...live.slice(0, LIVE_SHOWN));
    if (found.more || live.length > LIVE_SHOWN) answers.push({ state: "more", text: answers.length ? "Bu aramaya uyan başka kayıt da var; numara, ad ya da tutarla daraltın." : "Bu söz çok kayıtta geçiyor, hepsine bakılamadı; aramaya bir söz daha ekleyin." });
    if (!answers.length) {
      const closed = [...new Set(LIVE.filter(spec => !can(spec.table)).map(spec => AREAS[TABLE_PERMISSIONS[spec.table]]))];
      const head = closed.length ? `Bu aramaya uyan silme izi yok; duran kayıt görebildiğiniz bölümlerde bulunamadı (görme yetkiniz olmadığı için aranmayan: ${closed.join(", ")}).` : "Bu aramaya uyan kayıt bulunamadı ve bu şirketin geçmişinde silme izi yok.";
      const elsewhere = closed.length ? "Kayıt başka şirkette ya da bir arşiv yılında olabilir." : "Kayıt başka şirkette ya da bir arşiv yılında olabilir ya da hiç kaydedilmemiştir.";
      answers.push({ state: "none", text: `${head} ${lostSentence() || elsewhere} Telefon en az 7 hanesiyle aranır. Personel kartı, kaldırılan sekmedeki kaydın notu ve serbest sayfa satırının notu burada aranmaz; kendi ekranından bakın.` });
    }
    return { answers, found: answers[0].state !== "none" };
  }

  return { page, all, batch, togetherNotes, people, whereIs, whereOf, rangeOf, subjectOf, detailOf, sentenceOf, batchRows };
}
