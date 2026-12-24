// Devrin ŞÜPHELİ ALACAK satırlarının kimliği — tek yer (2.5.4 D1). Yazan: plan.mjs. Okuyan: tek borç sırası, Alacak Yaşlandırma, defter, Devri Yenile, Mahsup Et, Açık Faturalar.
//
// Kimlik `devir-<yıl>-supheli-<kayıt>[:<sıra><ek>]`; ek, payın K'de hangi kalemde durduğunu söyler (S-BRLD-2 = A: satır kalemlere bölünür):
//   i.<fatura>    satış faturası (asıl belgenin kimliği; ikinci devirde de aynı kalır)      t.<kalem>  taksit kartının kalemi
//   i.bilinmiyor  bir kalemin payı, hangi kalem olduğu bilinmiyor                             f          faturasız pay
// Önceki sürümlerin yazdıkları (yeni sürüm yazmaz): `k` — 2.5.3'ün fatura payı, faturası yazılmamış; eksiz — 2.5.2'nin bölünmemiş tek satırı, faturasız okunur.
// Tutar / gün satırın kendisindedir (amount, due_date); göç yok. Bağımsız modül: hiçbir şey içe aktarmaz (döngü olmasın).
const PIECE = /^devir-(\d{4})-supheli-([^:]+)(?::\d+([kf]|[ti]\.[^:]+))?$/;
const INVOICE_ITEM = /^devir-(\d{4})-kalem-inv:(?:.+:)?([^:]+)$/;

export const UNKNOWN_ITEM = "i.bilinmiyor";

/** Şüpheli alacak satırı → { year, record, tag } (tag: yukarıdaki ek; eksizde ""); başka satır → null. */
export function doubtfulPieceOf(id) {
  const match = PIECE.exec(String(id || ""));
  return match ? { year: match[1], record: match[2], tag: match[3] || "" } : null;
}

// Faturasız payın (f) günleri ikidir (2.5.4 D1 tur 2): Vade Tarihi borcun kendi vadesidir (yeni yılda tek borç sırası onunla dizer), asıl hareket günü açıklamadadır ("… · Kalem gg.aa.yyyy)" —
// Alacak Yaşlandırma faturasız borcu hareket gününden yaşlandırır). İki gün aynıysa ve tek parçaysa açıklamada gün yoktur. Önceki sürümlerin satırında Vade Tarihi de hareket günüdür.
export const MOVEMENT_DAY_GLOB = "* · Kalem [0-3][0-9].[01][0-9].[12][0-9][0-9][0-9])";
/** Açıklamadaki asıl hareket günü (yyyy-aa-gg); yoksa "". */
export function movementDayOf(note) {
  const match = / · Kalem (\d{2})\.(\d{2})\.(\d{4})\)$/.exec(String(note || ""));
  return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
}

/** Fatura / taksit kaleminin payı mı (devirsizde kalemin içinde yaşlanır, 'Faturasız' sütununa girmez)? */
export const isItemPiece = piece => Boolean(piece?.tag) && piece.tag !== "f";

// Şüpheliye alınmış fatura yeni yılda iki satırdadır: KALEM (`devir-<yıl>-kalem-inv:<fatura>` — şüpheli olmayan kalan; tamamı şüpheliyse 0,00 TL) ve şüpheli PAY. İkisinin ortak anahtarı
// "<yıl>|<fatura>"; işlev kendi satırı olmayan kimlikte "" döner.
export function invoiceItemKey(id) {
  const match = INVOICE_ITEM.exec(String(id || ""));
  return match ? `${match[1]}|${match[2]}` : "";
}
export function invoiceShareKey(id) {
  const piece = doubtfulPieceOf(id);
  return piece?.tag.startsWith("i.") && piece.tag !== UNKNOWN_ITEM ? `${piece.year}|${piece.tag.slice(2)}` : "";
}
/** Taksit kartının payı (`t.<kalem>`) → kalemin kimliği: taksit; taksitlere bölünmemiş kalanda kart. Başka satırda "". */
export function cardShareKey(id) {
  const piece = doubtfulPieceOf(id);
  return piece?.tag.startsWith("t.") ? piece.tag.slice(2) : "";
}

/** Tamamı şüpheliye alınmış faturanın 0,00 TL'lik kalemi: bağ / mahsup hedefidir; hareket listelerinde (cari kartı, ekstre, Tüm Cari Hareketleri) gösterilmez. */
export const isEmptyInvoiceItem = line => !line.debit && !line.credit && invoiceItemKey(line.id) !== "";
