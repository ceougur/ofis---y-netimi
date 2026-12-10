// 2.5.2 D4c TUR 3 (İş 2 — B5; BM-D4C2-0 B5, S-KD3-3 = a; tasarım docs/devir/2.5.2-DEVAM/d4c3-tasarim.md §b) — DEVİRLİ DOSYANIN AÇIK FATURA KALEMLERİ.
// Yıl sonu devri K'de açık kalan faturayı yeni yıla `devir-<yıl>-kalem-inv:<fatura>` cari satırı olarak yazar (lib/devir/plan.mjs accountRows; fatura ≤K veriyle arşivde kalır).
// Fatura tablosunu okuyan özetler (Açık Faturalar ve Yaşlandırma, Genel Bakış'ın açık fatura satırları — Şirketler Özeti de oradan, Alacak Yaşlandırma'nın fatura kalemleri)
// bu kalemi görmüyordu: devirli dosyada açık fatura 0, alacak 'Faturasız' sütununa düşüyordu. Bu yardımcı kalemleri faturanın openItems biçiminde verir (DEVİRLİ = DEVİRSİZ):
//   - Kalan TEK BORÇ SIRASINDAN (routes/invoices.mjs allEntryStates → lib/obligation-queue.mjs; BM-T2-1 = (b): kalem faturanın kendi kalemi gibi bağ / mahsup hedefi; bağsız
//     tahsilat en önce vadesi gelene) — kalan − kart payı (devirsiz faturanın GÖSTERİLEN açığı gibi: S229 = A); cari kartı ve Kapatılacak Fatura ile aynı sayı.
//   - Numara ve belge tarihi kalemin açıklamasından ("Devir: <no> (<gg.aa.yyyy>)" — plan.mjs itemText), vade kalemin asıl vadesi (due_date), yön kalemin yönünden
//     (borç → satış / alacak tarafı, alacak → alış / borç tarafı).
// Devirsiz dosyada (devir satırı yok) TEK satırlık yoklama (kısmi dizin idx_account_entries_devir_run) → boş dizi: çağıranların sonucu AYNEN.
// BİLİNEN SINIR (rapor d4c3 'BİLİNEN SINIRLAR'): 'Fatura Tutarı' devredilen tutardır (K'den önce kısmen ödenmiş faturada asıl toplam arşivde).
// 2.5.2 D4a TUR 14 düzeltmesi (d4c3'ün ikinci cümlesi yanlıştı — ölçüldü, docs/kanit/2026-12-05/d4a14-iade/): K'de açık İADE BELGESİ fatura kalemi DEĞİLDİR — devir onu
// `devir-<yıl>-kalem-line:<iadenin cari satırı>` (ödeme rolü, "Devir: Cari Kalemi (<gün>)"; alıştan iade) olarak yazar ya da (satıştan iade) carinin net satırına katar; bu yardımcı
// onu hiç vermez → devirli Açık Faturalar'da satır yok, Açık Alacak / Açık Borç 0 (devirsiz: 'Alacak (Alıştan İade)' / 'Borç (Satıştan İade)' Kalan 120). Cari bakiyesi iki dosyada
// aynı. Düzeltme sonraki devir turunda (rapor d4a14 'SONRAKİ DEVİR TURUNA').

const DEVIR_INVOICE_ITEM = "devir-____-kalem-inv:%";
const NOTE = /^Devir: (.+) \((\d{2})\.(\d{2})\.(\d{4})\)$/;
const cents = value => Math.round((Number(value) || 0) * 100);
const dayDiff = (date, day) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86_400_000);

function hasDevirColumn(store) {
  return store.all("PRAGMA table_info(account_entries)").some(row => row.name === "devir_run");
}

/** Dosyada devrin yazdığı fatura kalemi var mı (tek satır; devirsiz dosyada false). */
export function hasDevirInvoiceItems(store) {
  if (!hasDevirColumn(store)) return false;
  return Boolean(store.get("SELECT 1 AS found FROM account_entries WHERE devir_run <> '' AND id LIKE ? LIMIT 1", DEVIR_INVOICE_ITEM));
}

/**
 * Devir fatura kalemleri, invoices().openItems satır biçiminde ({ id, number, kind, side, accountId, accountName, phone, dueDate, issueDate, payable, open, state, days, devirKalemi }).
 * entryStates: () => Map(satır kimliği → { side, remaining, covered }) — yalnız kalem varsa çağrılır (tek borç sırası bir kez kurulur).
 * Kalanı 0 olan kalem dönmez. Silinmiş carinin kalemi dönmez (fatura listesi gibi).
 */
export function devirOpenInvoiceItems(store, day, { entryStates } = {}) {
  if (!hasDevirInvoiceItems(store)) return [];
  const rows = store.all(
    `SELECT e.id, e.account_id AS accountId, e.kind, e.amount, e.note, e.due_date AS dueDate, e.date, a.name AS accountName, a.phone AS phone
     FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL
     WHERE e.devir_run <> '' AND e.id LIKE ? ORDER BY e.due_date, e.id`,
    DEVIR_INVOICE_ITEM,
  );
  if (!rows.length) return [];
  const states = typeof entryStates === "function" ? entryStates() : entryStates;
  // 2.5.2 KTA-IADE (a) — S-KTAH-1 = A (devirli = devirsiz; karşı yönlü iki belge birbirini yalnız Mahsup Et ile kapatır): Kalan tek borç sırasının FATURA DURUMU geçişinden (devirsiz faturanın
  // açığını veren geçiş — routes/invoices.mjs allEntryStates().devirSide); önceden NET geçişten (entries) okunuyordu: aynı carinin yeni yıldaki açık alış faturası devir satış kaleminin
  // Kalan'ını düşürüyordu (devirsiz 1.200 / devirli 600). Harita yoksa (eski çağıran) NET geçiş — bugünkü davranış.
  const sideStates = states?.devirSide || null;
  const out = [];
  for (const row of rows) {
    const state = sideStates?.get ? sideStates.get(row.id) || null : states?.get ? states.get(row.id) : null;
    if (!state) continue;
    const openMinor = cents(state.remaining) - cents(state.covered);
    if (!(openMinor > 0)) continue;
    const note = NOTE.exec(String(row.note || ""));
    const sale = row.kind === "debt";
    const dueDate = row.dueDate || (note ? `${note[4]}-${note[3]}-${note[2]}` : row.date);
    const days = dayDiff(dueDate, day);
    const payableMinor = cents(Math.abs(Number(row.amount) || 0));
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
