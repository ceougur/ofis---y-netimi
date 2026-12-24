// 2.5.5 go-ekran — Gider Ödemesi sözleşmesinin (docs/devir/2.5.5-DEVAM/go-sozlesme.md §2, §3, §6, §10) SAHTE SUNUCUSU: yalnız ekran denemeleri için.
// Ders 61: sahte, gerçeğin reddettiği isteği o da reddeder. Cümleler ve kodlar sözleşmeden AYNEN; kabul eden sahte yanıt yazılmaz.
export const GIDER_TURLERI = Object.freeze([
  ["rent", "Kira"], ["utilities", "Elektrik, Su ve Doğalgaz"], ["telecom", "İnternet ve Telefon"], ["office", "Kırtasiye ve Ofis Malzemesi"], ["fuel", "Yakıt ve Ulaşım"],
  ["repair", "Bakım ve Onarım"], ["advisory", "Danışmanlık, Muhasebe ve Hukuk"], ["food", "Yemek ve İkram"], ["insurance", "Sigorta"], ["software", "Yazılım ve Abonelik"],
  ["cleaning", "Temizlik ve Güvenlik"], ["salary", "Maaş ve Personel"], ["marketing", "Reklam ve Pazarlama"], ["freight", "Nakliye ve Kargo"], ["other", "Diğer Giderler"],
].map(([code, label]) => Object.freeze({ code, label })));
export const turAdi = code => GIDER_TURLERI.find(item => item.code === code)?.label || "";
const HATA = {
  "expense-code-invalid": [400, "Gider Türü listede yok; listeden seçin."],
  "expense-customer": [409, "Gider Ödemesi yalnız Tedarikçi ve Diğer türlü caride işaretlenir."],
  "expense-linked-doc": [409, "Faturaya ya da iadeye bağlı ödeme gider ödemesi olarak işaretlenmez; gider faturada yazılıdır."],
  "expense-method": [409, "POS İadesi gider ödemesi olarak işaretlenmez."],
  "expense-linked": [409, "Bu satır bir gider ödemesinin karşılığı; ödemeyi açıp Gider Ödemesi kutusundan değiştirin."],
  "expense-stale": [409, "Seçilen ödemelerden birinin kalanı değişti; hiçbiri yazılmadı. Listeyi yenileyip yeniden deneyin."],
  "reason-invalid": [400, "Neden yalnız müşterinin Alacak Yaz kaydında seçilir."],
};
export const hata = (code, more = {}) => ({ status: HATA[code][0], code, error: HATA[code][1], ...more });
/** Değersiz Alacak'lı cariyi alacaklı yapan Alacak Yaz (cümledeki tutar SONUÇ alacağıdır). */
export const degersizSorusu = tutar => ({
  status: 409, code: "credit-over-write-off", creditBalance: tutar,
  error: `Bu caride Değersiz Alacak var; bu kayıt cariyi ${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: Number.isInteger(tutar) ? 0 : 2, maximumFractionDigits: 2 }).format(tutar)} TL alacaklı yapacak. Alacak gerçekten doğduysa onaylayın; değersiz yazılan alacağa ilişkin bir indirimse kaydetmeyin.`,
});
/** Kaydet / Düzelt gövdesinin reddi ya da null. type: carinin türü; marked: PUT'ta kaydın işareti ({ code, … } ya da null); posRefund: POS İadesi satırı. */
export function giderReddi(body, { type, marked = null, posRefund = false } = {}) {
  if (body.reason && !(type === "customer" && body.kind === "credit")) return hata("reason-invalid");
  if (body.reason && body.reason !== "discount") return hata("reason-invalid");
  const olacak = body.expense === undefined ? Boolean(marked) : body.expense === true;
  if (!olacak || body.kind !== "out") return null;
  if (type === "customer" && !marked) return hata("expense-customer");
  if (body.invoiceId || body.refundOf) return hata("expense-linked-doc");
  if (posRefund || body.posId) return hata("expense-method");
  if (body.expenseCode && !turAdi(body.expenseCode)) return hata("expense-code-invalid");
  return null;
}
