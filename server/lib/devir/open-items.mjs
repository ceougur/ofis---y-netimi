// 2.5.2 D4c TUR 3 (İş 2 — B5; BM-D4C2-0 B5, S-KD3-3 = a; tasarım docs/devir/2.5.2-DEVAM/d4c3-tasarim.md §b) — DEVİRLİ DOSYANIN AÇIK FATURA KALEMLERİ.
// Yıl sonu devri K'de açık kalan faturayı yeni yıla `devir-<yıl>-kalem-inv:<fatura>` cari satırı olarak yazar (lib/devir/plan.mjs accountRows; fatura ≤K veriyle arşivde kalır).
// Fatura tablosunu okuyan özetler (Açık Faturalar ve Yaşlandırma, Genel Bakış'ın açık fatura satırları — Şirketler Özeti de oradan, Alacak Yaşlandırma'nın fatura kalemleri)
// bu kalemi görmüyordu: devirli dosyada açık fatura 0, alacak 'Faturasız' sütununa düşüyordu. Bu yardımcı kalemleri faturanın openItems biçiminde verir (DEVİRLİ = DEVİRSİZ):
//   - Kalan TEK BORÇ SIRASINDAN (routes/invoices.mjs allEntryStates → lib/obligation-queue.mjs; BM-T2-1 = (b): kalem faturanın kendi kalemi gibi bağ / mahsup hedefi; bağsız
//     tahsilat en önce vadesi gelene) — kalan − kart payı (devirsiz faturanın GÖSTERİLEN açığı gibi: S229 = A); cari kartı ve Kapatılacak Fatura ile aynı sayı.
//   - Numara ve belge tarihi kalemin açıklamasından ("Devir: <no> (<gg.aa.yyyy>)" — plan.mjs itemText), vade kalemin asıl vadesi (due_date), yön kalemin yönünden
//     (borç → satış / alacak tarafı, alacak → alış / borç tarafı).
// Devirsiz dosyada (devir satırı yok) TEK satırlık yoklama (kısmi dizin idx_account_entries_devir_run) → boş dizi: çağıranların sonucu AYNEN.
// BİLİNEN SINIR (rapor d4c3 'BİLİNEN SINIRLAR'): 'Fatura Tutarı' devredilen tutardır (K'den önce kısmen ödenmiş faturada asıl toplam arşivde) — 2.5.3 P4b (B 214): Açık Faturalar raporu
// özgün tutarı arşivden okur (aşağıda withOriginalPayables); bu yardımcının kendi çıktısı AYNEN devredilen tutardır.
// 2.5.2 D4a TUR 14 düzeltmesi (d4c3'ün ikinci cümlesi yanlıştı — ölçüldü, docs/kanit/2026-12-05/d4a14-iade/): K'de açık İADE BELGESİ fatura kalemi DEĞİLDİR — devir onu
// `devir-<yıl>-kalem-line:<iadenin cari satırı>` (ödeme rolü, "Devir: Cari Kalemi (<gün>)"; alıştan iade) olarak yazar ya da (satıştan iade) carinin net satırına katar; bu yardımcı
// onu hiç vermez → devirli Açık Faturalar'da satır yok, Açık Alacak / Açık Borç 0 (devirsiz: 'Alacak (Alıştan İade)' / 'Borç (Satıştan İade)' Kalan 120). Cari bakiyesi iki dosyada
// aynı. Düzeltme sonraki devir turunda (rapor d4a14 'SONRAKİ DEVİR TURUNA').
// 2.5.2 KTA-IADE (c) — D4a TUR 14 İş 3 (BAŞ MİMAR NETLEŞTİRMESİ (2)): devir planı açık iade belgesinin cari satırı kalemini belge numarası + türüyle yazar ("Devir: <no> Alıştan İade (<gün>)" —
// lib/devir/plan.mjs itemText). `returns: true` verilince bu kalem de döner: alıştan iade 'sale' tarafı (Açık Alacak — 'Alacak (Alıştan İade)'), satıştan iade 'purchase' tarafı (Açık Borç —
// 'Borç (Satıştan İade)'), isReturn: true; Kalan tek borç sırasının fatura durumu geçişinden (kalem − bağlı geri ödemeler). Devirsiz invoices().openItems iade belgesini YALNIZ `returns: true`
// ile verir (Açık Faturalar); Genel Bakış ve Alacak Yaşlandırma iadeyi okumaz — varsayılan (returns verilmezse) bu yüzden AYNEN (iade kalemi dönmez).
// BİLİNEN SINIR (AYNEN): "Devirli dosyada iade belgesinin Fatura Tutarı devredilen (açık) tutardır; belgenin asıl toplamı arşiv yılındadır."

import { INVOICE_KINDS } from "../invoice-math.mjs";
import { withArchiveDb } from "./archive-invoices.mjs";
import { doubtfulPieceOf } from "./doubtful-piece.mjs";
import { documentRowIds, hasHistory, historyRows, readHistories, sourceOf } from "./history.mjs";

const DEVIR_INVOICE_ITEM = "devir-____-kalem-inv:%";
/**
 * Geri yüklenen kaydın bağlı olduğu GEÇEN YIL faturasına neden bağlanmadığı ("" = devir kalemi değil). Fatura bu yılın dosyasında satır değildir ("silindi" denmez): kalemi duruyorsa açığı bu kayda
 * yetmiyordur; durmuyorsa Devri Yenile'nin yeni devrinde açık değildir (iptal, iade ya da tahsil edilmiş).
 */
export function devirBondReason(store, id, held) {
  const year = /^devir-(\d{4})-kalem-inv:/.exec(String(id || ""))?.[1];
  if (!year) return "";
  return store.get("SELECT 1 AS found FROM account_entries WHERE id = ?", id) ? held : `31.12.${year} itibarıyla artık açık olmadığı için`;
}
/** Silindikten sonra yıl devredilen kaydın bağlı olduğu fatura: yeni yıla açık geçtiyse devrin yazdığı kalemin kimliği, geçmediyse verilen kimlik (S-258-127 = A). */
export function carriedInvoiceOf(store, accountId, id) {
  if (!id || store.get("SELECT 1 AS found FROM invoices WHERE id = ?", id) || store.get("SELECT 1 AS found FROM account_entries WHERE id = ?", id)) return id;
  return store.all("SELECT id FROM account_entries WHERE account_id = ? AND devir_run <> '' AND id LIKE ?", accountId, DEVIR_INVOICE_ITEM).find(row => sourceOf(row.id) === sourceOf(id))?.id || id;
}
/** Kaydın bağlı olduğu fatura bu dosyada yoksa arşiv yıllarından birinde durduğu (2.5.8 T1-63): { number, why } ya da null (gerçekten silinmiş). archives: archiveYearsOf. */
export function archivedInvoiceOf(archives, id) {
  for (const { year, file } of id ? archives : []) {
    const row = withArchiveDb(file, db => db.get("SELECT number, status FROM invoices WHERE id = ?", id));
    if (row) return { number: row.number || "", why: row.status === "cancelled" ? "iptal edildiği için" : `${year} yılının dosyasında kaldığı için` };
  }
  return null;
}
const DEVIR_LINE_ITEM = "devir-____-kalem-line:%";
const RETURN_NOTE = /^Devir: (.+) (Alıştan İade|Satıştan İade) \((\d{2})\.(\d{2})\.(\d{4})\)$/;
const KALEM_ROW = /^devir-\d{4}-kalem-(?:inv|line):/;
const NOTE = /^Devir: (.+) \((\d{2})\.(\d{2})\.(\d{4})\)$/;
// Belge numarası olmayan kalemlerin adları (plan.mjs itemText).
const KALEM_LABELS = new Set(["Fatura", "İade", "Borç Yaz", "Alacak Yaz", "Karşılıksız Evrak", "Taksit Kartı Kalanı", "Cari Kalemi"]);
export const isReturnNote = note => RETURN_NOTE.test(String(note || ""));
/** Devir kalemi satırının açıklamasındaki belge no ve gün ({ no, date }); belgesiz kalemde (Borç Yaz …) ve tanınmayan açıklamada no "". */
export function kalemBelgesi(note) {
  const match = RETURN_NOTE.exec(String(note || "")) || NOTE.exec(String(note || ""));
  if (!match) return { no: "", date: "" };
  const [year, month, day] = match.slice(-3).reverse();
  return { no: KALEM_LABELS.has(match[1]) ? "" : match[1], date: `${year}-${month}-${day}` };
}
/** Devir kaleminin belgesinin künyesi: { yil: belgenin durduğu arşiv yılı (ardışık devirlerde en içteki), no, tarih }; devir kalemi değilse null. */
export function kalemKunyesi(id, note) {
  const year = KALEM_ID.exec(String(id || ""))?.[1];
  if (!year) return null;
  const { no, date } = kalemBelgesi(note);
  return { yil: year, no, tarih: date };
}
const cents = value => Math.round((Number(value) || 0) * 100);
const dayDiff = (date, day) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);
// 2.5.2 KTA-IADE (a): tek borç sırasının satır durumu haritasına (allEntryStates) devir kalemlerinin FATURA DURUMU Kalan'ını okuyan işlev bağlanır — haritanın KENDİSİNE alan
// eklenmez (Map'in gizli sınıfı değişince sıcak okuyucular yavaşlıyordu; hız ölçümü). Çağıran: routes/invoices.mjs.
const DEVIR_SIDE = new WeakMap();
export function attachDevirSide(entries, read) {
  if (entries && typeof read === "function") DEVIR_SIDE.set(entries, read);
  return entries;
}

function hasDevirColumn(store) {
  return store.all("PRAGMA table_info(account_entries)").some(row => row.name === "devir_run");
}

/** Dosyada devrin yazdığı fatura kalemi var mı (tek satır; devirsiz dosyada false). */
export function hasDevirInvoiceItems(store) {
  if (!hasDevirColumn(store)) return false;
  return Boolean(store.get("SELECT 1 AS found FROM account_entries WHERE devir_run <> '' AND id LIKE ? LIMIT 1", DEVIR_INVOICE_ITEM));
}

/** Dosyada devrin yazdığı açık iade belgesi kalemi var mı (tek satır; devirsiz dosyada false). */
function hasDevirReturnItems(store) {
  if (!hasDevirColumn(store)) return false;
  return Boolean(store.get("SELECT 1 AS found FROM account_entries WHERE devir_run <> '' AND id LIKE ? AND note LIKE 'Devir: % İade (%' LIMIT 1", DEVIR_LINE_ITEM));
}

// 2.5.4 D1 tur 2 (devirli = devirsiz): Alacak Yaşlandırma ve Nakit Akış, devirsiz faturanın NET kalanını okur (invoices().openItems net: aynı carinin alış faturasına netleşen kısım düşülmüş). Önceden
// devir kaleminin Kalan'ı onlara da Açık Faturalar'ın okuduğu yerden (fatura durumu) geliyordu: borç yanlış dilime düşüyor, şüpheliye alınmış tutar beklenen tahsilat görünüyordu.
/** Devir kalemlerinin NET kalanı: satır kimliği → { remaining, covered }; tek borç sırasının açık kalemlerinden. */
function netStatesOf(obligations, withoutDoubtful) {
  const out = new Map();
  for (const [accountId, { items }] of obligations || []) {
    for (const item of items) if (item.lineId.startsWith("devir-")) out.set(item.lineId, { remaining: item.remaining - (withoutDoubtful ? item.doubtful || 0 : 0), covered: 0, accountId });
  }
  return out;
}

/** 31.12'de kapalıyken yeni yılda açık duran belgelerin satırı veri tabanında yoktur: geçmişten. accountId: states TEK carinin durumuysa (devirSideOf) o cari. */
function reopenedRows(store, states, rows, returns, accountId = "") {
  const known = new Set(rows.map(row => row.id));
  const ownerOf = state => accountId || state?.accountId;
  const open = state => state && ownerOf(state) && cents(state.remaining) > cents(state.covered);
  // Açık eski kalemlerin çoğu fatura değildir (binlerce hareket): kalemler tek tek değil, carinin geçmişindeki belgelerden aranır.
  const accounts = new Set();
  for (const [id, state] of states || []) if (open(state) && !accounts.has(ownerOf(state)) && !known.has(id) && KALEM_ROW.test(id)) accounts.add(ownerOf(state));
  if (!accounts.size) return [];
  const wanted = [];
  for (const [accountId, history] of readHistories(store, accounts)) if (history) for (const id of documentRowIds(history)) if (!known.has(id) && open(states.get(id))) wanted.push({ id, accountId });
  const found = [...historyRows(store, wanted).values()].filter(row => row.id.includes("-kalem-inv:") || (returns && RETURN_NOTE.test(row.note)));
  if (!found.length) return [];
  const written = new Set(store.all("SELECT id FROM account_entries WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(found.map(row => row.id))).map(row => row.id));
  const people = new Map(store.all("SELECT id, name, phone FROM accounts WHERE deleted_at IS NULL AND id IN (SELECT value FROM json_each(?))", JSON.stringify(found.map(row => row.accountId))).map(row => [row.id, row]));
  return found.filter(row => !written.has(row.id) && people.has(row.accountId)).map(row => ({ ...row, accountName: people.get(row.accountId).name, phone: people.get(row.accountId).phone }));
}
/**
 * 2.5.8 (A24; S-KD3-3 = a): carinin satırı yazılmamış açık eski faturaları — Kapatılacak Fatura ve Mahsup Et'te seçilir. states: carinin devirSideOf sonucu. Taksitli fatura kendi kartından kapanır,
 * listeye girmez. Dönüş: historyRows satırları.
 */
export const reopenedOf = (store, accountId, states) => (states && hasHistory(store) ? reopenedRows(store, states, [], false, accountId).filter(row => !row.planned) : []);
const isManual = line => line.origin === "account" && (line.kind === "debt" || line.kind === "credit");
/**
 * 2.5.8 (ET-47 (b); S-258-13 = A): geçen yılların elle yazılmış Alacak Yaz / Borç Yaz'ları, 31.12'de başka belgeye netleşmiş kısımlarıyla: [{ id: devir kalemi, kind, amount: tutar − eski mahsupları,
 * date: hareket günü }]. Geçmişi olmayan devirde (Sadece Bakiyeyi Aktar) boş.
 */
export function pastManualEntries(store, accountId, kind) {
  const history = hasHistory(store) ? readHistories(store, [accountId]).get(accountId) : null;
  if (!history) return [];
  const used = new Map();
  for (const offset of history.offsets) if (offset.counterType === "entry") used.set(offset.counterId, (used.get(offset.counterId) || 0) + cents(offset.amount));
  return history.lines.filter(line => isManual(line) && line.kind === kind)
    .map(line => ({ id: `devir-${history.year}-kalem-line:${line.id}`, kind, amount: (cents(line.debit || line.credit) - (used.get(line.id) || 0)) / 100, date: line.date }));
}
/**
 * Mahsubun geçen yıldaki belgesi, devredilmemiş dosyadaki adıyla (S-258-57 = A): "Alış A-12", "Alacak Yaz 10.12.2026"; başka kalemde ve geçmişi olmayan devirde "". field: mahsubun belgeyi tutan sütunu —
 * devirde satırı yazılmamış (31.12'de kapanmış) belgede boştur, kimlik arşiv başvurusundadır.
 */
export function pastCounterName(store, offsetId, field = "counter_id") {
  const row = hasHistory(store) ? store.get(`SELECT account_id AS accountId, ${field} AS id FROM invoice_offsets WHERE id = ?`, offsetId) : null;
  const past = row && (!row.id || KALEM_ROW.test(row.id)) ? readHistories(store, [row.accountId]).get(row.accountId) : null;
  if (!past) return "";
  const source = sourceOf(row.id) || store.get("SELECT archive_id AS id FROM archive_refs WHERE src_table = 'invoice_offsets' AND src_id = ? AND field = ?", offsetId, field)?.id || "";
  const doc = past.invoices.find(invoice => invoice.id === source);
  if (doc) return `${INVOICE_KINDS[doc.kind].short} ${past.numbers.get(source) || ""}`.trim();
  const line = past.lines.find(item => item.id === source && isManual(item));
  return line ? `${line.kind === "credit" ? "Alacak Yaz" : "Borç Yaz"} ${line.date.split("-").reverse().join(".")}` : "";
}
/** Carinin (until verildiyse o güne kadarki) satır mahsupları, belgenin asıl kimliğiyle (devir kaleminde eski satırınki; Devri Yenile'nin boşalttığı bağda arşiv başvurusunki): Map(kimlik → TL). */
export function entryOffsets(store, accountId, until = "") {
  const refs = Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'archive_refs'"));
  const out = new Map();
  for (const { id, total } of store.all(
    `SELECT ${refs ? "COALESCE(NULLIF(o.counter_id, ''), (SELECT r.archive_id FROM archive_refs r WHERE r.src_table = 'invoice_offsets' AND r.src_id = o.id AND r.field = 'counter_id'), '')" : "o.counter_id"} AS id, SUM(o.amount) AS total
     FROM invoice_offsets o WHERE o.counter_type = 'entry' AND o.account_id = ? AND o.date <= ? GROUP BY 1`,
    accountId,
    until || "9999-12-31",
  )) out.set(sourceOf(id), (cents(out.get(sourceOf(id))) + cents(total)) / 100);
  return out;
}
const devirDayOf = id => `${Number(id.slice(6, 10)) + 1}-01-01`;
/** Devir kaleminin satırını devir mi yazdı: belge seçilince yazılan satır (openReopened) devrin yazım anını taşımaz. */
export const writtenByDevir = row => row.createdAt === `${devirDayOf(row.id)}T00:00:00.000Z`;
/**
 * Seçilen belgenin devir kalemini 0,00 TL ile yazar (tamamı şüpheliye alınmış faturanın kalemi gibi — S-MSUX-1 = A; tutarı devrin toplam satırındadır, bakiye ve defter değişmez). Bağı / mahsubu yazan
 * işlemin içinde çağrılır; satır varsa ya da belge devir kalemi değilse bir şey yapmaz. Kilitli döneme satır girmez: gün, Dönem Kilidi'nin ertesi günüdür.
 */
export function openReopened(store, bank, accountId, id, { userId, at, lock = "" }) {
  if (!/^devir-\d{4}-kalem-(?:inv|line):/.test(String(id || "")) || store.get("SELECT 1 AS found FROM account_entries WHERE id = ?", id)) return;
  const row = historyRows(store, [{ id, accountId }]).get(id);
  if (!row) return;
  const day = devirDayOf(id);
  const free = lock >= day ? new Date(Date.parse(`${lock}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10) : day;
  store.run(
    `INSERT INTO account_entries (id, account_id, kind, amount, date, note, source, source_id, due_date, expected_date, is_opening, created_by, created_at, devir_run, devir_role)
     SELECT ?, ?, ?, 0, ?, ?, '', '', ?, ?, 0, ?, ?, run_id, '' FROM devir_history WHERE account_id = ? ORDER BY year DESC LIMIT 1`,
    id, accountId, row.kind, free, row.note, row.dueDate, row.expectedDate, userId, at, accountId,
  );
  bank.assertWrittenNonMoney("account_entries", id);
}
/**
 * Devir fatura kalemleri, invoices().openItems satır biçiminde ({ id, number, kind, side, accountId, accountName, phone, dueDate, issueDate, payable, open, state, days, devirKalemi }).
 * entryStates: () => Map(satır kimliği → { side, remaining, covered }) — yalnız kalem varsa çağrılır (tek borç sırası bir kez kurulur).
 * obligations: () => Map(cari → tek borç sırasının sonucu) — verilirse entryStates yerine kalemin NET kalanı (netStatesOf); withoutDoubtful: şüpheliye alınmış kısım hariç (openItems ile aynı ad).
 * Kalanı 0 olan kalem dönmez. Silinmiş carinin kalemi dönmez (fatura listesi gibi). accountId: yalnız o cari (entryStates o carinin devirSideOf durumu olabilir).
 */
export function devirOpenInvoiceItems(store, day, { entryStates, obligations = null, withoutDoubtful = false, returns = false, accountId = "" } = {}) {
  const invoiceItems = hasDevirInvoiceItems(store);
  const returnItems = returns === true && hasDevirReturnItems(store);
  const history = hasHistory(store);
  if (!invoiceItems && !returnItems && !history) return [];
  const pick = "SELECT e.id, e.account_id AS accountId, e.kind, e.amount, e.note, e.due_date AS dueDate, e.date, a.name AS accountName, a.phone AS phone FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL";
  const own = accountId ? " AND e.account_id = ?" : "";
  const args = accountId ? [accountId] : [];
  const rows = invoiceItems ? store.all(`${pick} WHERE e.devir_run <> '' AND e.id LIKE ?${own} ORDER BY e.due_date, e.id`, DEVIR_INVOICE_ITEM, ...args) : [];
  if (returnItems) rows.push(...store.all(`${pick} WHERE e.devir_run <> '' AND e.id LIKE ? AND e.note LIKE 'Devir: % İade (%'${own} ORDER BY e.due_date, e.id`, DEVIR_LINE_ITEM, ...args).filter(row => RETURN_NOTE.test(String(row.note || ""))));
  if (!rows.length && !history) return [];
  const states = obligations ? netStatesOf(obligations(), withoutDoubtful) : typeof entryStates === "function" ? entryStates() : entryStates;
  // 2.5.2 KTA-IADE (a) — S-KTAH-1 = A (devirli = devirsiz; karşı yönlü iki belge birbirini yalnız Mahsup Et ile kapatır): Kalan tek borç sırasının FATURA DURUMU geçişinden (devirsiz faturanın
  // açığını veren geçiş — routes/invoices.mjs attachDevirSide); önceden NET geçişten (entries) okunuyordu: aynı carinin yeni yıldaki açık alış faturası devir satış kaleminin
  // Kalan'ını düşürüyordu (devirsiz 1.200 / devirli 600). Harita yoksa (eski çağıran) NET geçiş — bugünkü davranış.
  const sideStates = (states && DEVIR_SIDE.get(states)?.()) || null;
  if (history) rows.push(...reopenedRows(store, sideStates || states, rows, returns === true, accountId));
  const out = [];
  for (const row of rows) {
    const state = sideStates?.get ? sideStates.get(row.id) || null : states?.get ? states.get(row.id) : null;
    if (!state) continue;
    const openMinor = cents(state.remaining) - cents(state.covered);
    if (!(openMinor > 0)) continue;
    const ret = RETURN_NOTE.exec(String(row.note || ""));
    if (ret) {
      // Açık iade belgesi: alıştan iade tedarikçinin borcu (Açık Alacak), satıştan iade müşterinin alacağı (Açık Borç) — devirsiz invoices().openItems RETURN_SIDE ile aynı yön.
      const purchaseReturn = ret[2] === "Alıştan İade";
      const issueDate = `${ret[5]}-${ret[4]}-${ret[3]}`;
      const dueDate = row.dueDate || issueDate;
      const days = dayDiff(dueDate, day);
      const payableMinor = cents(Math.abs(Number(row.amount) || 0));
      out.push({
        id: row.id,
        number: ret[1],
        kind: purchaseReturn ? "purchase_return" : "sale_return",
        side: purchaseReturn ? "sale" : "purchase",
        isReturn: true,
        accountId: row.accountId,
        accountName: row.accountName,
        phone: row.phone || "",
        dueDate,
        issueDate,
        payable: payableMinor / 100,
        open: openMinor / 100,
        state: days < 0 ? "overdue" : openMinor < payableMinor ? "partial" : "open",
        days,
        devirKalemi: true,
      });
      continue;
    }
    const note = NOTE.exec(String(row.note || ""));
    const sale = row.kind === "debt";
    const dueDate = row.dueDate || (note ? `${note[4]}-${note[3]}-${note[2]}` : row.date);
    const days = dayDiff(dueDate, day);
    // 2.5.4 D1: şüpheliye alınmış faturanın açığı kalemin tutarını aşar (kalem yalnız şüpheli olmayan kısmı taşır; tamamı şüpheliyse 0,00 TL) → tutar en az açığı kadar.
    const payableMinor = Math.max(openMinor, cents(Math.abs(Number(row.amount) || 0)));
    out.push({
      id: row.id,
      number: note ? note[1] : "",
      kind: sale ? "sale" : "purchase",
      side: sale ? "sale" : "purchase",
      accountId: row.accountId,
      accountName: row.accountName,
      phone: row.phone || "",
      dueDate,
      issueDate: note ? `${note[4]}-${note[3]}-${note[2]}` : row.date,
      payable: payableMinor / 100,
      open: openMinor / 100,
      state: days < 0 ? "overdue" : openMinor < payableMinor ? "partial" : "open",
      days,
      devirKalemi: true,
    });
  }
  return out;
}

// 2.5.4 D1 — S-254-D1 = A (kullanıcı 22.12.2026, AYNEN: "Hepsinde öneri"): önceki sürümün yazdığı devirde şüpheli payın hangi faturaya ait olduğu dosyada yoktur (ek `k` ya da eksiz tek satır) →
// o faturalar Açık Faturalar'da görünmez; rapor bunu söyler. 2.5.3'ün devrini (`k`) Devri Yenile düzeltir; 2.5.2'ninki (eksiz) yenilenemez — kaynağının şeması eski ("sema-farki" reddi) — faturalar
// o yılın arşivindedir. Faturasız pay (`f`) sayılmaz: onun faturası yoktur.
/** Önceki sürümün devrettiği, faturası yazılmamış şüpheli alacak: [{ year, amount, renewable }] (yıl sırasıyla). accountId verilirse o carinin. Silinmiş cari sayılmaz (raporun satırları gibi). */
export function unlistedDoubtful(store, accountId = "") {
  if (!hasDevirColumn(store)) return [];
  const rows = store.all(
    `SELECT e.id, e.amount FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL
     WHERE e.id >= 'devir-' AND e.id < 'devir.' AND e.id LIKE 'devir-____-supheli-%' AND e.kind = 'debt' AND e.devir_run <> ''${accountId ? " AND e.account_id = ?" : ""}`,
    ...(accountId ? [accountId] : []),
  );
  const years = new Map();
  for (const row of rows) {
    const piece = doubtfulPieceOf(row.id);
    if (!piece || (piece.tag !== "" && piece.tag !== "k")) continue;
    const year = years.get(piece.year) || { minor: 0, renewable: false };
    years.set(piece.year, { minor: year.minor + cents(row.amount), renewable: year.renewable || piece.tag === "k" });
  }
  return [...years].sort(([a], [b]) => (a < b ? -1 : 1)).map(([year, { minor, renewable }]) => ({ year, amount: minor / 100, renewable }));
}

// 2.5.3 P4b — B 214 (S-BITIS-1 (2); BİLİNEN SINIR 2.5.2: "2.5.3: özgün tutar arşivden okunur ya da neden cümlesi yazılır"): devirli dosyada Açık Faturalar'ın 'Fatura Tutarı' sütunu K'de kısmen
// ödenmiş faturada devredilen açığı (kalemin tutarı) gösteriyordu (800'lük faturanın 500'ü K'den önce ödenmiş → devirli 300, devirsiz 800). Yeni yıl dosyası belgenin özgün tutarını TAŞIMAZ
// (≤K fatura arşive ayrılır ve yeni yılda budanır — lib/devir/apply.mjs APPLY_RULES invoices; kalemin satırında yalnız açıklama "Devir: <no> (<gün>)" ve devredilen tutar; vat_invoice_openings
// yalnız KDV günü K'den sonra olan faturaların satırlarını taşır, archive_refs yalnız belgenin künyesini yazar) → özgün tutar ARŞİVDEN okunur. Okuma YOLU (ders 47 — öğe başına arşiv açılmaz): kalem
// kimliğinden (`devir-<yıl>-kalem-inv:<fatura>` / `devir-<yıl>-kalem-line:<iadenin cari satırı>`) yıl ve kaynak çıkar; her arşiv yılı İÇİN BİR KEZ salt okunur açılır (withArchiveDb), o yılın
// bütün kalemleri TEK sorguyla (json_each) okunur: fatura kalemi → invoices.try_payable (devirsiz invoices().openItems'ın 'payable'ı ile aynı alan), iade kalemi → iadenin cari satırının
// kaynağı olan belgenin try_payable'ı. Yalnız gösterim: Kalan (open), vade, gün, yön, özet ve bakiye DEĞİŞMEZ; arşiv bulunamaz / açılamaz / belge yoksa kalemin tutarı kalır (bugünkü davranış).
// Ardışık devirlerde kimlik iç içedir (`devir-<yıl₂>-kalem-inv:devir-<yıl₁>-kalem-inv:<fatura>`): belge EN İÇTEKİ yılın arşivindedir.
const KALEM_ID = /^(?:devir-\d{4}-kalem-(?:inv|line):)*devir-(\d{4})-kalem-(inv|line):(.+)$/;
/**
 * items: devirOpenInvoiceItems çıktısı (ya da onunla karışık liste — devir kalemi olmayan öğe AYNEN döner). archives: [{ year, file }] (lib/devir/archive-invoices.mjs archiveYearsOf).
 * Dönüş: yeni dizi; özgün tutarı arşivde bulunan devir kaleminin 'payable'ı belgenin özgün tutarıdır ('state' ona göre — kısmi / açık).
 */
export function withOriginalPayables(items, archives = []) {
  if (!Array.isArray(items) || !items.length || !archives?.length) return items;
  const wanted = new Map();
  for (const item of items) {
    if (!item?.devirKalemi) continue;
    const match = KALEM_ID.exec(String(item.id || ""));
    if (!match) continue;
    const [, year, kind, source] = match;
    if (!wanted.has(year)) wanted.set(year, { inv: new Map(), line: new Map() });
    const bucket = wanted.get(year)[kind];
    if (!bucket.has(source)) bucket.set(source, []);
    bucket.get(source).push(item.id);
  }
  if (!wanted.size) return items;
  const fileOf = new Map(archives.map(entry => [String(entry.year), entry.file]));
  const found = new Map();
  for (const [year, want] of wanted) {
    const file = fileOf.get(year);
    if (!file) continue;
    withArchiveDb(file, db => {
      const take = rows => {
        for (const row of rows) for (const id of (row.kind === "inv" ? want.inv : want.line).get(row.id) || []) found.set(id, Number(row.payable) || 0);
      };
      if (want.inv.size) take(db.all("SELECT id, 'inv' AS kind, try_payable AS payable FROM invoices WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify([...want.inv.keys()])));
      if (want.line.size) {
        take(db.all(
          "SELECT e.id, 'line' AS kind, i.try_payable AS payable FROM account_entries e JOIN invoices i ON i.id = e.source_id WHERE e.source = 'invoice' AND e.id IN (SELECT value FROM json_each(?))",
          JSON.stringify([...want.line.keys()]),
        ));
      }
      return true;
    });
  }
  if (!found.size) return items;
  return items.map(item => {
    if (!found.has(item.id)) return item;
    const payableMinor = Math.abs(cents(found.get(item.id)));
    const openMinor = cents(item.open);
    // Özgün tutar devredilen açıktan küçük olamaz (arşivde başka belge / bozuk satır) — o durumda kalemin tutarı kalır.
    if (!(payableMinor >= openMinor)) return item;
    return { ...item, payable: payableMinor / 100, state: item.days < 0 ? "overdue" : openMinor < payableMinor ? "partial" : "open" };
  });
}

/**
 * 2.5.8 (ET-02; S-258-13 = A): Faturalar listesinin sayacağı, geçen yıllardan devreden AÇIK belgeler — listede satırları yoktur (belge arşivde): devir kalemleri ve faturası arşivde kalan taksit kartları.
 * obligationsOf(cari): tek borç sırasının sonucu; sideOf: devirSideOf; entryStates: devirOpenInvoiceItems'a verilen harita. accountId: yalnız o cari.
 * Dönüş: [{ source: arşivdeki kimlik, line: iade belgesinin cari satırı mı, kind, planned, accountName, number, issueDate, open, covered, state }] — state Faturalar listesinin ödeme durumuyla aynı adlar.
 */
export function carriedInvoices(store, day, { entryStates, obligationsOf, sideOf, accountId = "" }) {
  const out = devirOpenInvoiceItems(store, day, { entryStates, returns: true, accountId }).map(item => {
    const [, , form, source] = KALEM_ID.exec(item.id);
    const covered = Number(sideOf(obligationsOf(item.accountId))?.get(item.id)?.covered) || 0;
    return { ...item, source, line: form === "line", planned: false, covered, state: item.isReturn ? "return" : item.state };
  });
  let cards = [];
  try {
    cards = store.all(
      `SELECT p.id AS planId, p.account_id AS accountId, a.name AS accountName, r.doc_no AS number, r.doc_date AS issueDate, r.archive_id AS source FROM archive_refs r
        JOIN plans p ON p.id = r.src_id AND p.deleted_at IS NULL JOIN accounts a ON a.id = p.account_id AND a.deleted_at IS NULL
        WHERE r.src_table = 'plans' AND r.field = 'invoice_id' AND r.archive_id <> ''${accountId ? " AND p.account_id = ?" : ""}`,
      ...(accountId ? [accountId] : []),
    );
  } catch {
    // arşiv başvurusu tablosu yok (göç öncesi kopya)
  }
  for (const card of cards) {
    // "back": karttan geri ödenen paranın borcu — faturanın değil, carinin borcudur (lib/obligation-queue.mjs taksit dökümü).
    const queue = obligationsOf(card.accountId);
    const items = [...(queue?.installments?.get(card.planId) || [])].filter(([id]) => id !== "back").map(([, row]) => row);
    const own = queue?.cardOpen?.get(card.planId);
    const open = own ? cents(own.open) : items.reduce((sum, row) => sum + cents(row.remaining), 0);
    if (!(open > 0)) continue;
    const late = own ? own.late : items.some(row => cents(row.remaining) > 0 && row.vade < day);
    out.push({ ...card, kind: "sale", line: false, planned: true, open: open / 100, covered: 0, state: late ? "overdue" : "installment" });
  }
  return out;
}
const faceKey = (line, source) => `${line ? 1 : 0}|${source}`;
// ETTN rastgele harf ve rakamdır: kısa bir sayı ("93") ilgisiz faturada da geçer. İlk öbeği (8 hane) ya da fazlası yazılınca aranır.
export const searchableEttn = (ettn, needle) => (String(needle).length < 8 ? "" : ettn || "");
/**
 * Devreden belgelerin arşivdeki yüzü: { get(belge) → { payable, profile, text, hit } ya da null (belgenin arşivi açılamadı) }. needle: kalem adında / kodunda aranan (küçük harf). Belge her arşivde
 * toplu aranır: ikinci devirde geçmişten okunan kalemin kimliği belgenin değil, son devrin yılını taşır.
 */
export function archivedFaces(items, archives, needle = "") {
  const out = new Map();
  const like = `%${needle}%`;
  for (const { file } of archives) {
    for (const line of [false, true]) {
      const ids = items.filter(item => item.line === line && !out.has(faceKey(line, item.source))).map(item => item.source);
      if (!ids.length) continue;
      const rows = withArchiveDb(file, db =>
        db.all(
          `SELECT ${line ? "e.id" : "i.id"} AS id, i.try_payable AS payable, i.profile, i.party_json AS party, i.note, i.order_no AS orderNo, i.despatch_no AS despatchNo, i.paper_no AS paperNo, i.ettn, COALESCE(a.tax_no, '') AS taxNo,
            EXISTS (SELECT 1 FROM invoice_lines l WHERE l.invoice_id = i.id AND (lower(l.name) LIKE ? OR lower(l.code) LIKE ?)) AS hit
            FROM invoices i LEFT JOIN accounts a ON a.id = i.account_id ${line ? "JOIN account_entries e ON e.source = 'invoice' AND e.source_id = i.id " : ""}WHERE ${line ? "e.id" : "i.id"} IN (SELECT value FROM json_each(?))`,
          like, like, JSON.stringify(ids),
        ),
      );
      for (const row of rows || []) {
        let party = "";
        try {
          party = JSON.parse(row.party || "{}").name || "";
        } catch {
          // alıcı bilgisi okunamadı
        }
        out.set(faceKey(line, row.id), { payable: Number(row.payable) || 0, profile: row.profile || "", text: [party, row.taxNo, row.note, row.orderNo, row.despatchNo, row.paperNo, searchableEttn(row.ettn, needle)].join(" "), hit: row.hit === 1 });
      }
    }
  }
  return { get: item => out.get(faceKey(item.line, item.source)) || null };
}
