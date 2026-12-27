// Değişiklik Geçmişi'nin okunması (2.5.7 K1): süzgeç ve sayfalama SQL'de; birlikte silinen belgeler tek satır; ayrıntı satırı, "kaydım nerede" cümlesi ve Excel. Yalnız OKUR.
// Ad, tutar ve numara önce izin kendisinden, eski kayıtta yoksa programdaki kayıttan ya da Silinenler'den okunur; hiçbirinde yoksa o parça yazılmaz (boş kutu görünmez).
import { AUDIT_GROUPS, AUDIT_LABELS, CLOSED_PLAN_SQL, DELETIONS_FILTER, DELETION_TYPES, auditLabel, closesPlan, isDeletion } from "./audit-catalog.mjs";
import { bookTypeLabel } from "./book-type.mjs";
import { parseJson } from "./http.mjs";
import { DIRECTIONS, INSTRUMENTS } from "./cheques.mjs";
import { INVOICE_KINDS } from "./invoice-math.mjs";

export const AUDIT_PAGE_SIZES = Object.freeze([50, 100, 200]);
export const AUDIT_EXPORT_MAX = 50_000;
const NEEDLE_MAX = 120;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const moneyText = value => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(Number(value) || 0);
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
const foldText = value => String(value ?? "").toLocaleLowerCase("tr-TR").replace(/[ıi̇]/g, "i").replace(/ç/g, "c").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o");
/** "1.250,50" · "1250,5" · "1250.5" → 1250.5; tutar değilse null. */
export function amountOf(term) {
  const raw = term.replace(/(₺|tl)$/i, "").replace(/^₺/, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(raw) || /^\d+(,\d{1,2})?$/.test(raw)) return Number(raw.replace(/\./g, "").replace(",", "."));
  return /^\d+\.\d{1,2}$/.test(raw) ? Number(raw) : null;
}
/** "26.12.2026" · "26.12" değil · "2026-12-26" → "2026-12-26"; gün değilse "". */
export function dayOf(term) {
  const found = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(term);
  const iso = found ? `${found[3]}-${two(found[2])}-${two(found[1])}` : DAY.test(term) ? term : "";
  return iso && !Number.isNaN(Date.parse(`${iso}T00:00:00Z`)) ? iso : "";
}
const termsOf = q => String(q || "").trim().slice(0, NEEDLE_MAX).split(/\s+/).filter(Boolean).slice(0, 8);
/** Yerel günün başlangıç anı (ISO); after: ertesi günün başlangıcı. */
const dayStart = (iso, after = 0) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d + after).toISOString();
};

// Adı izde yazmayan eski kayıtlar için: aranan metni taşıyan kayıtların kimlikleri.
const NAME_SOURCES = [
  ["accounts", ["name", "ref_no"]], ["plans", ["name", "ref_no"]], ["stock_items", ["name", "code"]], ["cheques", ["serial_no", "drawer"]], ["invoices", ["number", "paper_no", "party_json"]],
  ["bank_accounts", ["name", "bank_name"]], ["pos_terminals", ["name"]], ["trash", ["title", "detail"], "ref"], ["case_documents", ["name", "case_title"]], ["fin_events", ["no", "description"]],
];
const IDS_MAX = 2000;

export function createAuditLog({ store, roleName = key => key }) {
  const known = new Map();
  const has = table => {
    if (!known.has(table)) known.set(table, Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table)));
    return known.get(table);
  };
  const relatedIds = glob => {
    const ids = new Set();
    for (const [table, columns, key = "id"] of NAME_SOURCES) {
      if (ids.size >= IDS_MAX || !has(table)) continue;
      for (const row of store.all(`SELECT ${key} AS id FROM ${table} WHERE ${columns.map(column => `${column} GLOB ?`).join(" OR ")} LIMIT ${IDS_MAX}`, ...columns.map(() => glob))) if (row.id) ids.add(row.id);
    }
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
    add("payload_json GLOB ?", globOf(JSON.stringify(term).slice(1, -1)));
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

  const WITH_DELETE = "(type = 'invoice.cancelled' AND COALESCE(json_extract(payload_json, '$.withDelete'), 0) = 1)";
  function typeWhere(type) {
    if (!type) return null;
    // Belgeyle birlikte yazılan iptal izi (withDelete) silmenin parçasıdır; ikinci satır olmaz.
    if (type === DELETIONS_FILTER) return { sql: `((type IN (SELECT value FROM json_each(?)) AND NOT ${WITH_DELETE}) OR ${CLOSED_PLAN_SQL})`, args: [JSON.stringify(DELETION_TYPES)] };
    // Yalnız AUDIT_GROUPS'un kendi anahtarları grup sayılır ("constructor" gibi kalıtılan adlar önektir). LIKE'ın joker karakterleri (% _) önekte düz okunur.
    const prefixes = Object.hasOwn(AUDIT_GROUPS, type) ? AUDIT_GROUPS[type] : [type];
    return { sql: `(${prefixes.map(() => "type LIKE ? ESCAPE '\\'").join(" OR ")})`, args: prefixes.map(prefix => `${prefix.replace(/[\\%_]/g, ch => `\\${ch}`)}%`) };
  }

  /** Süzgeç → { sql, args } ("1" = süzgeç yok). query: { type, from, to, actor, q }. */
  function whereOf(query = {}) {
    const parts = [];
    const add = part => part && parts.push(part);
    add(typeWhere(query.type));
    if (DAY.test(query.from || "")) add({ sql: "created_at >= ?", args: [dayStart(query.from)] });
    if (DAY.test(query.to || "")) add({ sql: "created_at < ?", args: [dayStart(query.to, 1)] });
    if (query.actor) add({ sql: "actor_id = ?", args: [query.actor] });
    for (const term of termsOf(query.q)) add(termWhere(term));
    return { sql: parts.length ? parts.map(part => part.sql).join(" AND ") : "1", args: parts.flatMap(part => part.args) };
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
  const trashOf = ref => (ref && has("trash") ? store.get("SELECT kind, title, detail, payload_json AS payloadJson FROM trash WHERE ref = ? ORDER BY rowid DESC LIMIT 1", String(ref)) : null);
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
      const deleted = row ? null : parseJson(trashOf(entityId)?.payloadJson || "null", null)?.invoice;
      out.kind = INVOICE_KINDS[p.kind || row?.kind || deleted?.kind]?.label || "Fatura";
      out.no = String(p.number || row?.number || deleted?.number || "");
      out.name = p.accountName || parseJson(row?.partyJson || deleted?.party_json || "{}")?.name || nameOf("accounts", p.accountId || row?.accountId || deleted?.account_id);
      if (out.amount === undefined && (row || deleted)) out.amount = Number(row?.payable ?? deleted?.try_payable) || 0;
      out.date ||= dayText(row?.date || deleted?.issue_date);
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
      out.name = p.caseTitle || trashOf(entityId)?.title || "";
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
      out.name = String(p.name || p.caseKey || "");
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
    const money = /^(invoice|account|doubtful|plan|cheque|stock|cash|bank|tax)\.|^case\.payment\./.test(type);
    if (type === "user.renamed" || (type === "user.updated" && (payload.previousName || payload.previousUsername))) {
      if (payload.previousName) parts.push(`Ad: "${payload.previousName}" → "${payload.name}"`);
      if (payload.previousUsername) parts.push(`Kullanıcı adı: ${payload.previousUsername} → ${payload.username}`);
      if (type === "user.renamed") return parts.join(" · ");
    }
    if (type === "user.deleted") parts.push(`${payload.name} (${payload.username})`, payload.openTasks ? `${payload.openTasks} açık görev${payload.reassignedTo ? ` → ${payload.reassignedTo}` : " kişide kaldı"}` : "");
    else if (type === "user.restored") parts.push(`${payload.name} (${payload.username})`);
    else if (type.startsWith("role.")) parts.push(payload.name || "", payload.permissions ? `${payload.permissions.length} yetki` : "");
    else if (count > 1) parts.push(`${count} belge birlikte${type === "invoice.cancelled" ? " iptal edildi" : " silindi"}`, payload.batch?.size > count ? `${payload.batch.size} belge seçilmişti` : "");
    else if (money || type.startsWith("case.document.") || type.startsWith("source.row.")) {
      const subject = subjectOf(event);
      parts.push(subject.no || (type.startsWith("invoice.draft.") ? "Taslak" : ""), subject.name, subject.amount === undefined ? "" : moneyText(subject.amount), money ? subject.date : "");
    }
    if (type === "user.updated" && payload.grants) parts.push(`Kişiye özel: ${payload.grants.add?.length || 0} eklendi, ${payload.grants.remove?.length || 0} kaldırıldı`);
    if (payload.caseKey && !type.startsWith("case.payment.") && !parts.includes(payload.caseKey)) parts.push(`Kayıt ${payload.caseKey}`);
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
    if (type === "company.reset") parts.push(payload.mode === "all" ? "Tümünü Sıfırla" : "Tüm Hareketleri Sil");
    if (type.startsWith("dataset.missing.")) parts.push(`${payload.rows} kayıt`);
    if (payload.title && !type.startsWith("case.")) parts.push(payload.title);
    if (payload.recipient) parts.push(`Alıcı: ${payload.recipient}`);
    if (payload.key && type.startsWith("settings.")) parts.push(payload.key);
    if (type.startsWith("system.backup") && !String(event.entityId).startsWith("backup")) parts.push(String(event.entityId || ""));
    if (type === "accounting.book_type.updated") parts.push(`${bookTypeLabel(payload.from)} → ${bookTypeLabel(payload.to)}`);
    if (/^ledger\.period\./.test(type)) parts.push(payload.lockedUntil ? `${dayText(payload.lockedUntil)} ve öncesi` : payload.previous ? `önceki kilit ${dayText(payload.previous)}` : "");
    if (money && payload.reason && typeof payload.reason === "string" && isDeletion(type, payload)) parts.push(`Neden: ${payload.reason}`);
    if (payload.withDelete) parts.push("silme işleminin parçası");
    if (payload.ip) parts.push(payload.ip === "uzak" ? "uzaktan bağlanan cihaz" : `IP ${payload.ip}`);
    if (type.startsWith("staff.") && Array.isArray(payload.fields) && payload.fields.length) parts.push(`Alanlar: ${payload.fields.join(", ")}`);
    return [...new Set(parts.map(part => String(part ?? "").trim()).filter(Boolean))].join(" · ");
  }

  const VERBS = [[/\.cancelled$/, "iptal edildi"], [/\.reversed$/, "ters kaydedildi"], [/^company\.reset$/, "sıfırlandı"], [/^system\.backup_restore/, "geri yüklendi"], [/\.undone$/, "geri alındı"], [/\.removed$/, "kaldırıldı"]];
  const verbOf = (type, payload) => (closesPlan(type, payload) ? "kapatıldı" : type === "bank.plan.cancelled" ? "silindi" : VERBS.find(([pattern]) => pattern.test(type))?.[1] || "silindi");
  const placeText = ip => (!ip || ip === "unknown" ? "" : ip === "uzak" ? "uzaktan bağlanan cihazdan" : ip === "127.0.0.1" ? "sunucu bilgisayarından" : `${ip} adresli bilgisayardan`);
  const subjectText = subject => {
    const inside = [subject.no ? subject.name : "", subject.amount === undefined ? "" : moneyText(subject.amount)].filter(Boolean).join(", ");
    const head = subject.no || [subject.kind, subject.name].filter(Boolean).join(" ") || "Kayıt";
    return `${head}${inside ? ` (${inside})` : ""}`;
  };
  /** Silme izinin tek cümlesi: "SAT… (cari, tutar) 26.12.2026 14.32'de <kullanıcı> tarafından <bilgisayar>dan, 12 belgeyle birlikte silindi." Bilinmeyen parça yazılmaz. */
  function sentenceOf(event, { count = null } = {}) {
    const { day, time } = stampOf(event.createdAt);
    const together = count ?? (event.payload?.batch ? batchRows(event.payload.batch.id).length : 0);
    const from = placeText(event.payload?.ip);
    return `${subjectText(subjectOf(event))} ${day} ${atTime(time)} ${event.actorName} tarafından${from ? ` ${from}` : ""}${together > 1 ? `${from ? "," : ""} ${together} belgeyle birlikte` : ""} ${verbOf(event.type, event.payload)}.`;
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
    const wanted = Math.max(1, Math.floor(Number(query.page)) || 1);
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
  const batch = id => batchRows(id).map(event => ({ ...event, label: auditLabel(event.type, event.payload), detail: detailOf(event) }));
  /** Geçmişte izi olan kişiler (silinmiş kullanıcı dahil; son görünen adıyla). */
  function people() {
    return store
      .all("SELECT actor_id AS id, (SELECT x.actor_name FROM audit_events x WHERE x.actor_id = a.actor_id ORDER BY x.created_at DESC LIMIT 1) AS name FROM (SELECT DISTINCT actor_id FROM audit_events) a")
      .map(row => (row.id === "anonymous" ? { id: row.id, name: "Tanınmayan Giriş" } : row))
      .sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }

  // ---------- "Kaydım nerede?" ----------
  // Programda duran kayıtlar: silinmemişse neden görünmediği (iptal edilmiş, taslakta, kapatılmış, pasif) söylenir.
  const LIVE = [
    { table: "invoices", kind: "Fatura", text: ["number", "paper_no", "party_json"], amounts: ["try_payable", "payable_total"], days: ["issue_date"] },
    { table: "accounts", kind: "Cari", text: ["name", "ref_no"], open: "deleted_at IS NULL", name: "name" },
    { table: "plans", kind: "Taksit kartı", text: ["name", "ref_no"], amounts: ["total"], days: ["registered_on"], open: "deleted_at IS NULL", name: "name", amount: "total" },
    { table: "cheques", kind: "Çek / senet", text: ["serial_no", "drawer"], amounts: ["amount"], days: ["issue_date", "due_date"], open: "deleted_at IS NULL", name: "serial_no", amount: "amount", party: true },
    { table: "account_entries", kind: "Cari hareketi", text: ["note"], amounts: ["amount"], days: ["date"], amount: "amount", party: true },
    { table: "payments", kind: "Tahsilat", text: ["case_title", "note"], amounts: ["amount"], days: ["date"], name: "case_title", amount: "amount" },
    { table: "cash_entries", kind: "Kasa hareketi", text: ["description"], amounts: ["amount"], days: ["date"], name: "description", amount: "amount" },
    { table: "stock_items", kind: "Stok ürünü", text: ["name", "code"], open: "deleted_at IS NULL", name: "name" },
  ];
  function liveRows(terms) {
    const out = [];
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
        if (spec.party && !day) add("account_id IN (SELECT id FROM accounts WHERE name GLOB ?)", globOf(term));
        return parts.length ? `(${parts.join(" OR ")})` : "0";
      });
      for (const row of store.all(`SELECT * FROM ${spec.table} WHERE ${[...(spec.open ? [spec.open] : []), ...wheres].join(" AND ")} ORDER BY rowid DESC LIMIT 5`, ...args)) out.push({ spec, row });
    }
    return out;
  }
  function liveSentence({ spec, row }) {
    if (spec.table === "invoices") {
      const label = INVOICE_KINDS[row.kind]?.label || "Fatura";
      const text = `${row.number || label} (${[parseJson(row.party_json)?.name, moneyText(row.try_payable)].filter(Boolean).join(", ")})`;
      if (row.status === "draft") return { state: "draft", text: `${text} silinmedi; kaydedilmemiş taslak olarak duruyor (Faturalar › Taslaklar).` };
      if (row.status === "cancelled") {
        const trace = store.get(`SELECT ${COLUMNS} FROM audit_events WHERE entity_id = ? AND type = 'invoice.cancelled' ORDER BY rowid DESC LIMIT 1`, row.id);
        const by = trace ? sentenceOf(rowOf(trace)).replace(/\.$/, "") : `${text} ${[stampOf(row.cancelled_at).day, store.get("SELECT display_name AS name FROM users WHERE id = ?", row.cancelled_by || "")?.name].filter(Boolean).join(", ")} iptal edildi`;
        return { state: "cancelled", text: `${by}; silinmedi, Faturalar › İptal Edilenler sekmesinde duruyor.` };
      }
      return { state: "live", text: `${text} silinmedi; ${dayText(row.issue_date)} tarihiyle kayıtlı.` };
    }
    const party = spec.party ? nameOf("accounts", row.account_id) : "";
    const day = dayText(row.date || row.due_date || "");
    const text = `${[spec.kind, spec.name ? row[spec.name] : ""].filter(Boolean).join(" ")}${party || spec.amount ? ` (${[party, spec.amount ? moneyText(row[spec.amount]) : "", day].filter(Boolean).join(", ")})` : ""}`;
    if (spec.table === "plans" && row.status === "closed") return { state: "closed", text: `${text} silinmedi; kart kapatılmış.` };
    if (spec.table === "accounts" && row.status && row.status !== "active") return { state: "passive", text: `${text} silinmedi; cari pasif durumda.` };
    return { state: "live", text: `${text} silinmedi; kayıtlı.` };
  }
  /** Aranan kaydın yanıtı: silinmişse kim, ne zaman, nereden; duruyorsa durumu; izi yoksa öyle yazılır ("silinmiş" denmez). */
  function whereIs(q) {
    const terms = termsOf(q);
    if (!terms.length) return { answers: [], found: false };
    const answers = [];
    const query = whereOf({ type: DELETIONS_FILTER, q });
    for (const event of store.all(`SELECT ${COLUMNS} FROM audit_events WHERE ${query.sql} ORDER BY created_at DESC, rowid DESC LIMIT 5`, ...query.args).map(rowOf)) {
      if (event.type === "invoice.cancelled" && has("invoices") && store.get("SELECT 1 AS found FROM invoices WHERE id = ?", event.entityId)) continue; // duran belgenin yanıtı aşağıda
      const back = store.get(`SELECT ${COLUMNS} FROM audit_events WHERE entity_id = ? AND type LIKE '%.restored' AND rowid > (SELECT rowid FROM audit_events WHERE id = ?) ORDER BY rowid DESC LIMIT 1`, event.entityId, event.id);
      const at = back ? stampOf(back.createdAt) : null;
      answers.push({ state: "deleted", eventId: event.id, text: `${sentenceOf(event)}${back ? ` ${at.day} ${atTime(at.time)} ${back.actorName} tarafından Silinenler'den geri yüklendi.` : ""}` });
    }
    for (const item of liveRows(terms)) answers.push(liveSentence(item));
    if (!answers.length) answers.push({ state: "none", text: "Bu aramaya uyan kayıt yok ve bu şirketin geçmişinde silme izi bulunmuyor. Kayıt başka şirkette ya da bir arşiv yılında olabilir ya da hiç kaydedilmemiştir." });
    return { answers: answers.slice(0, 8), found: answers[0].state !== "none" };
  }

  return { page, all, batch, people, whereIs, whereOf, subjectOf, detailOf, sentenceOf, batchRows };
}
