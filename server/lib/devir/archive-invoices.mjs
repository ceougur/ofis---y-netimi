// 2.5.2 KTA-IADE (b) — S-DKD2-3 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula"; DEVIR-PLANI G13 (1) / G14 'G13 yanıtları (1)': "arşivdeki faturaya salt okunur
// başvuru (yıl, belge no, tarih, kalemler); iade yeni yılda 610 / 191 ↔ cari; açık kalem varsa önce onu kapatır; KDV iade ayında; stok yeni yıla girer; e-Belge'de asıl belgeye başvuru").
// Devirden SONRA geçen yılın (arşive ayrılmış) faturasına iade: asıl fatura ve kalemleri ARŞİV DOSYASINDAN SALT OKUNUR okunur (node:sqlite readOnly — dosyaya yazılmaz, yan dosya açılmaz;
// arşiv görünümünün göç / bütünlük işi ortak katmanda — burada yalnız okunan tablolar: invoices, invoice_lines, accounts, users; bu kolonlar arşiv şemalarında değişmedi).
// Kimlik: istemciye `arsiv:<yıl>:<fatura>` (salt okunur başvuru); yeni yılın belgesine bağ devrin KENDİ biçimiyle yazılır (routes/invoices.mjs — açık kalemde devir kalemi, kapanmışta '' +
// archive_refs; lib/devir/apply.mjs 9 / 9b ile aynı) — Devri Yenile / Geri Al ve tek borç sırası devirden ÖNCE yazılmış iade gibi görür.
import { existsSync } from "node:fs";
import { openDatabase } from "../db.mjs";
import { archiveFileOf } from "./archives.mjs";

const TOKEN = /^arsiv:(\d{4}):(.{1,120})$/;
const KALEM_INV = /^(?:devir-\d{4}-kalem-inv:)*devir-(\d{4})-kalem-inv:(.+)$/;
/** `arsiv:<yıl>:<fatura>` → { year, id } ya da null. */
export function parseArchiveInvoiceId(value) {
  const match = TOKEN.exec(String(value || ""));
  return match ? { year: match[1], id: match[2] } : null;
}
export const archiveInvoiceToken = (year, id) => `arsiv:${year}:${id}`;
/** Devir fatura kaleminin kimliği (`devir-<yıl>-kalem-inv:<fatura>`) → { year, id } ya da null. Ardışık devirlerde kimlik iç içedir: belge EN İÇTEKİ yılın arşivindedir. */
export function parseKalemInvoiceId(value) {
  const match = KALEM_INV.exec(String(value || ""));
  return match ? { year: match[1], id: match[2] } : null;
}

// Arşivin kesim günü (K); bilinmiyorsa yılın son günü.
export const cutoffOf = entry => (/^\d{4}-\d{2}-\d{2}$/.test(String(entry.cutoff || "")) ? entry.cutoff : `${entry.year}-12-31`);
/** Şirketin arşiv dosyası olan yılları (yeniden eskiye). companies: kayıt defteri (archivesOf, dirsOf, get); devirsiz şirkette []. missing: dosyası bulunamayan yıllar da. */
export function archiveYearsOf(companies, companyId, { missing = false } = {}) {
  if (!companies?.archivesOf || !companyId) return [];
  let entries = [];
  try {
    entries = companies.archivesOf(companyId) || [];
  } catch {
    return [];
  }
  if (!entries.length) return [];
  const company = companies.get?.(companyId);
  const dataDir = company ? companies.dirsOf(company)?.dataDir : "";
  if (!dataDir) return [];
  return entries
    .map(entry => ({ year: String(entry.year), cutoff: entry.cutoff || "", runId: entry.runId || "", file: archiveFileOf(dataDir, entry.year) }))
    .filter(entry => missing || existsSync(entry.file))
    .sort((a, b) => (a.year < b.year ? 1 : -1));
}

/** Açık dosyadan ÖNCE devredilmiş yıllar (dosyası bulunamayan dahil). base: dosyanın devir tabanı — Devri Yenile oturumunda açık olan yıl kendi arşivinden ikinci kez sayılmaz. */
export const closedArchives = (companies, companyId, base) => (base ? archiveYearsOf(companies, companyId, { missing: true }).filter(entry => cutoffOf(entry) <= base) : []);

/** Arşiv dosyasını SALT OKUNUR açıp fn(db)'yi çalıştırır; her durumda kapatır. Açılamazsa null döner (çağıran açık Türkçe iletiyle durur). */
export function withArchiveDb(file, fn) {
  let db;
  try {
    db = openDatabase(file, { readOnly: true });
  } catch {
    return null;
  }
  try {
    return fn({ get: (sql, ...args) => db.prepare(sql).get(...args), all: (sql, ...args) => db.prepare(sql).all(...args) });
  } catch {
    // Okuma hatası (eksik kolon / bozuk sayfa): açılamamış gibi — çağıran 'arşiv açılamadı' iletisiyle durur, hiçbir kayıt değişmez.
    return null;
  } finally {
    try {
      db.close();
    } catch {
      // kapatma hatası asıl sonucu ezmez
    }
  }
}

/**
 * 2.5.5: fatura arşive ayrıldıktan sonraki devredilmiş yıllarda (later: sonraki arşivler) o faturanın kalemlerine kesilmiş iadeler — kalem → miktar; her arşivden kendi kesim gününe kadar,
 * arşiv başına bir açılış ve bir toplu sorgu. Arşiv açılamazsa o yıl ({ unreadable: yıl }).
 */
function returnedInLaterArchives(entries, entry, lineIds) {
  const returned = new Map();
  for (const later of lineIds.length ? entries.filter(item => item.year > entry.year) : []) {
    const rows = withArchiveDb(later.file, db =>
      db.all(
        `SELECT r.origin_line_id AS originId, SUM(r.qty) AS qty FROM invoice_lines r JOIN invoices i ON i.id = r.invoice_id AND i.status = 'issued' AND i.issue_date <= ?
         WHERE r.origin_line_id IN (SELECT value FROM json_each(?)) GROUP BY r.origin_line_id`,
        cutoffOf(later), JSON.stringify(lineIds),
      ));
    if (!rows) return { unreadable: later.year };
    for (const row of rows) returned.set(row.originId, (returned.get(row.originId) || 0) + (Number(row.qty) || 0));
  }
  return { returned };
}
const addReturned = (returned, extra) => {
  for (const [id, qty] of extra) returned.set(id, (returned.get(id) || 0) + qty);
};

/**
 * Arşivdeki faturanın satırı + kalemleri + ARŞİVDE kesilmiş iadelerin kalem başına miktarı. invoiceSql / lineSql: routes/invoices.mjs'in okuma sorguları (aynı biçim — `original` nesnesi
 * canlı faturayla aynı alanlar). Fatura arşivde yoksa false; arşiv açılamazsa null (çağıran ikisini ayrı iletiyle söyler). later: sonraki devredilmiş yılların arşivleri — iadeleri `returned`'a
 * eklenir; açılamayan yıl `unreadable`'da.
 */
export function readArchiveInvoice(entry, id, { invoiceSql, lineSql, later = [] }) {
  const found = withArchiveDb(entry.file, db => {
    const row = db.get(`${invoiceSql} WHERE i.id = ?`, id);
    if (!row) return false;
    const lines = db.all(`${lineSql} WHERE l.invoice_id = ? ORDER BY l.seq`, id);
    const returned = new Map();
    if (lines.length) {
      // Yalnız K ve öncesindeki iadeler (K'den sonrakiler yeni yıl dosyasında sayılır — arşiv budanmamış olsa da iki kez sayılmaz).
      for (const item of db.all(
        `SELECT r.origin_line_id AS originId, SUM(r.qty) AS qty FROM invoice_lines r JOIN invoices i ON i.id = r.invoice_id AND i.status = 'issued' AND i.issue_date <= ?
         WHERE r.origin_line_id IN (${lines.map(() => "?").join(", ")}) GROUP BY r.origin_line_id`,
        cutoffOf(entry), ...lines.map(line => line.id),
      )) returned.set(item.originId, Number(item.qty) || 0);
    }
    return { row, lines, returned };
  });
  if (!found) return found;
  const after = returnedInLaterArchives(later, entry, found.lines.map(line => line.id));
  if (after.unreadable) return { ...found, unreadable: after.unreadable };
  addReturned(found.returned, after.returned);
  return found;
}

/**
 * İade arama listesi için carinin (ya da bütün carilerin) arşivdeki kaydedilmiş faturaları (yeni → eski; en çok `limit`). kind: "sale" | "purchase".
 * Dönüş: { invoices: [{ row, lines, returned }] } — çağıran canlı arama ile AYNI süzgeci (aranan sözcük, iade edilebilir kalem) uygular. later: sonraki devredilmiş yılların arşivleri (iadeleri
 * düşülür). Bu arşiv ya da biri açılamazsa miktar bilinmez → { unreadable: yıl }.
 */
export function archiveReturnCandidates(entry, { kind, accountId = "", invoiceSql, lineSql, limit = 2000, later = [] }) {
  const found =
    withArchiveDb(entry.file, db => {
      const rows = db.all(`${invoiceSql} WHERE i.kind = ? AND i.status = 'issued' AND i.issue_date <= ?${accountId ? " AND i.account_id = ?" : ""} ORDER BY i.issue_date DESC, i.issue_time DESC LIMIT ${Number(limit) || 2000}`, kind, cutoffOf(entry), ...(accountId ? [accountId] : []));
      if (!rows.length) return [];
      const ids = rows.map(row => row.id);
      const linesOf = new Map();
      for (const line of db.all(`${lineSql} WHERE l.invoice_id IN (SELECT value FROM json_each(?)) ORDER BY l.invoice_id, l.seq`, JSON.stringify(ids))) {
        if (!linesOf.has(line.invoiceId)) linesOf.set(line.invoiceId, []);
        linesOf.get(line.invoiceId).push(line);
      }
      const returned = new Map();
      for (const item of db.all(
        `SELECT r.origin_line_id AS originId, SUM(r.qty) AS qty FROM invoice_lines r JOIN invoices i ON i.id = r.invoice_id AND i.status = 'issued' AND i.issue_date <= ?
         WHERE r.origin_line_id IN (SELECT l.id FROM invoice_lines l WHERE l.invoice_id IN (SELECT value FROM json_each(?))) GROUP BY r.origin_line_id`,
        cutoffOf(entry), JSON.stringify(ids),
      )) returned.set(item.originId, Number(item.qty) || 0);
      return rows.map(row => ({ row, lines: linesOf.get(row.id) || [], returned }));
    });
  if (!found) return { unreadable: entry.year };
  if (!found.length) return { invoices: found };
  const after = returnedInLaterArchives(later, entry, found.flatMap(item => item.lines.map(line => line.id)));
  if (after.unreadable) return { unreadable: after.unreadable };
  addReturned(found[0].returned, after.returned); // aynı harita bütün faturalarda
  return { invoices: found };
}

/**
 * 2.5.2 UD #4586 — BM-UD4586-DVR-1 = A (BAŞ MİMAR KARARI 11.12.2026 10:25 UTC; S-UD4586-1 = A, S-KS35-2 = A — devirli = devirsiz): tek borç sırasının (lib/obligation-queue.mjs) arşiv
 * başvurulu satış iadesini asıl faturasına ve faturanın yeni yıla taşınan KENDİ kartına bağlaması için TOPLU okuma (kuyruk saf işlevdir; girdi kurucusu lib/obligation-input.mjs
 * obligationExtras çağırır). Devirli dosyada iadenin `original_id`'si devrin biçimindedir ('' ya da devir kalemi) ve faturanın kendi kartının `invoice_id`'si devirde '' yapılmıştır;
 * ikisinin de karşılığı archive_refs'tedir (iade: src_table 'invoices' / field 'original_id' — routes writeReturnArchiveRef ya da apply 9b; kart: 'plans' / 'invoice_id' — apply).
 * Dönüş: { returns: Map(iade → { id: arşivdeki fatura, date: faturanın günü }), cards: Map(arşivdeki fatura → kart) } ya da null (başvurulu satış iadesi yoksa — devirsiz dosyada
 * tablo boş: tek sorgu, ikinci sorgu YOK). accountId verilirse yalnız o carinin (idx_archive_refs_src ile); verilmezse bütün cariler (iki sorgu; cari başına sorgu yok — ders 47).
 */
export function archiveReturnLinksOf(store, accountId = null) {
  let rows;
  try {
    rows = accountId
      ? store.all("SELECT r.src_id AS returnId, r.archive_id AS archiveId, r.doc_date AS date FROM invoices i JOIN archive_refs r ON r.src_table = 'invoices' AND r.src_id = i.id AND r.field = 'original_id' WHERE i.account_id = ? AND i.kind = 'sale_return' AND r.archive_id <> ''", accountId)
      : store.all("SELECT r.src_id AS returnId, r.archive_id AS archiveId, r.doc_date AS date FROM archive_refs r JOIN invoices i ON i.id = r.src_id AND i.kind = 'sale_return' WHERE r.src_table = 'invoices' AND r.field = 'original_id' AND r.archive_id <> ''");
  } catch {
    return null; // archive_refs yoksa (göç öncesi kopya)
  }
  if (!rows.length) return null;
  const returns = new Map(rows.map(row => [row.returnId, { id: row.archiveId, date: String(row.date || "") }]));
  const wanted = new Set(rows.map(row => row.archiveId));
  const cardRows = accountId
    ? store.all("SELECT r.src_id AS planId, r.archive_id AS archiveId FROM plans p JOIN archive_refs r ON r.src_table = 'plans' AND r.src_id = p.id AND r.field = 'invoice_id' WHERE p.account_id = ? AND p.deleted_at IS NULL AND r.archive_id <> ''", accountId)
    : store.all("SELECT r.src_id AS planId, r.archive_id AS archiveId FROM archive_refs r JOIN plans p ON p.id = r.src_id AND p.deleted_at IS NULL WHERE r.src_table = 'plans' AND r.field = 'invoice_id' AND r.archive_id <> ''");
  const cards = new Map(cardRows.filter(row => wanted.has(row.archiveId)).map(row => [row.archiveId, row.planId]));
  return { returns, cards };
}

// 2.5.2 KTA-IADE (b): kullanıcının iadesinin arşivdeki asıl faturaya başvurusu (archive_refs; lib/devir/apply.mjs 9b ile aynı sütunlar). Çağıran: routes/invoices.mjs (aynı işlemin
// içinde, belge yazıldıktan sonra; tablo yoksa çağırmaz). Satır KULLANICININ iadesine aittir, devrin değil: devir_run = '' (kimlik `kullanici:invoices:<iade>:original_id`) — Devri
// Yenile önceki devrin satırlarını (devir_run = önceki çalışma) siler; devrin biçimiyle yazılsaydı Yenile'den sonra asıl fatura künyesi kaybolurdu. Burada (lib/devir/) çünkü devir
// sütunlarını yalnız lib/devir/ ve göç yazar (test/devir-d4a4-kilit-istisna).
export function writeReturnArchiveRef(store, returnId, original, stamp) {
  store.run("DELETE FROM archive_refs WHERE src_table = 'invoices' AND src_id = ? AND field = 'original_id'", returnId);
  store.run(
    "INSERT OR REPLACE INTO archive_refs (id, devir_run, src_table, src_id, field, year, doc_no, doc_date, archive_id, created_at) VALUES (?, '', 'invoices', ?, 'original_id', ?, ?, ?, ?, ?)",
    `kullanici:invoices:${returnId}:original_id`, returnId, String(original.archived.year), String(original.number || ""), String(original.issueDate || ""), original.id, stamp,
  );
}
