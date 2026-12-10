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
const KALEM_INV = /^devir-(\d{4})-kalem-inv:(.+)$/;
/** `arsiv:<yıl>:<fatura>` → { year, id } ya da null. */
export function parseArchiveInvoiceId(value) {
  const match = TOKEN.exec(String(value || ""));
  return match ? { year: match[1], id: match[2] } : null;
}
export const archiveInvoiceToken = (year, id) => `arsiv:${year}:${id}`;
/** Devir fatura kaleminin kimliği (`devir-<yıl>-kalem-inv:<fatura>`) → { year, id } ya da null. */
export function parseKalemInvoiceId(value) {
  const match = KALEM_INV.exec(String(value || ""));
  return match ? { year: match[1], id: match[2] } : null;
}

// Arşivin kesim günü (K); bilinmiyorsa yılın son günü.
const cutoffOf = entry => (/^\d{4}-\d{2}-\d{2}$/.test(String(entry.cutoff || "")) ? entry.cutoff : `${entry.year}-12-31`);
/** Şirketin arşiv dosyası olan yılları (yeniden eskiye). companies: kayıt defteri (archivesOf, dirsOf, get); devirsiz şirkette []. */
export function archiveYearsOf(companies, companyId) {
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
    .filter(entry => existsSync(entry.file))
    .sort((a, b) => (a.year < b.year ? 1 : -1));
}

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
 * Arşivdeki faturanın satırı + kalemleri + ARŞİVDE kesilmiş iadelerin kalem başına miktarı. invoiceSql / lineSql: routes/invoices.mjs'in okuma sorguları (aynı biçim — `original` nesnesi
 * canlı faturayla aynı alanlar). Fatura arşivde yoksa false; arşiv açılamazsa null (çağıran ikisini ayrı iletiyle söyler).
 */
export function readArchiveInvoice(entry, id, { invoiceSql, lineSql }) {
  return withArchiveDb(entry.file, db => {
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
}

/**
 * İade arama listesi için carinin (ya da bütün carilerin) arşivdeki kaydedilmiş faturaları (yeni → eski; en çok `limit`). kind: "sale" | "purchase".
 * Dönüş: [{ row, lines, returned }] — çağıran canlı arama ile AYNI süzgeci (aranan sözcük, iade edilebilir kalem) uygular.
 */
export function archiveReturnCandidates(entry, { kind, accountId = "", invoiceSql, lineSql, limit = 2000 }) {
  return (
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
    }) || []
  );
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
