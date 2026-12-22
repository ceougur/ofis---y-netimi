// Kabul betiklerinin uydurma tabloları (bugün = 22.12.2026, sahte saat).
const iki = n => String(n).padStart(2, "0");
// Kart çıkarmayan, sorunsuz, tek sekmeli tablo.
export const ARAC = { "ARAÇ TAKİP": [["MARKASI", "MODELİ", "PLAKASI", "YAĞ DEĞİŞİM KM Sİ"], ["FORD", "CONNECT", "42 ABC 01", ""]] };
// 24 kayıt: tutar + son ödeme tarihi + durum + sorumlu → dört kart, ilk ikisi şeritte.
export const DOSYA = { DOSYALAR: [["DOSYA NO", "MÜVEKKİL", "TUTAR", "SON ÖDEME TARİHİ", "DURUM", "SORUMLU"], ...Array.from({ length: 24 }, (_, i) => [`2026/${100 + i}`, `Örnek Kişi ${i + 1}`, `${(i + 3) * 1250},00 TL`, `${iki(1 + (i % 28))}.${i % 2 ? "01.2027" : "12.2026"}`, ["Açık", "Kapalı", "Beklemede"][i % 3], ["Ayşe Demir", "Can Ak"][i % 2]])] };
// Yalnız Durum kolonu kart çıkarır (12 Açık, 5 Kapalı, 3 Beklemede); tek bulgu 'bilgi' düzeyinde (geçersiz telefon) → rozet YOK.
export const DURUM = { İŞLER: [["İŞ NO", "AÇIKLAMA", "TELEFON", "DURUM"], ...Array.from({ length: 20 }, (_, i) => [`IS-${100 + i}`, `Örnek iş ${i + 1}`, i === 3 ? "0500 12" : `0500 000 20 ${iki(i)}`, i < 12 ? "Açık" : i < 17 ? "Kapalı" : "Beklemede"])] };
// İki sekme. 'Alacaklar': kartlı; 1 uyarı grubu (boş DOSYA NO) + 1 bilgi grubu (telefon) + bir satırda Toplam − Ödenen ≠ Kalan (akıllı denetim uyarısı).
// 'Rehber': kartsız, puanı %100. Rozet kuralı (açık sekmenin uyarı grupları + sayfanın tutarsızlık uyarıları): Alacaklar 2, Rehber 1.
export const IKILI = {
  Alacaklar: [["DOSYA NO", "MÜVEKKİL", "TELEFON", "TOPLAM TUTAR", "ÖDENEN", "KALAN"], ...Array.from({ length: 20 }, (_, i) => { const t = 12000 + i * 500, o = 4000 + i * 100, p = n => `${n.toLocaleString("tr-TR")},00`; return [i === 7 ? "" : `A-${100 + i}`, `Örnek Kişi ${i + 1}`, i === 3 ? "0500 12" : `0500 000 10 ${iki(i)}`, ...(i === 5 ? ["21.000,00", "12.500,00", "21.000,00"] : [p(t), p(o), p(t - o)])]; })],
  Rehber: [["KİŞİ NO", "ADI SOYADI", "ADRES"], ...Array.from({ length: 12 }, (_, i) => [`R-${100 + i}`, `Örnek Tanıdık ${i + 1}`, `Örnek Mahallesi ${i + 1}. Sokak No ${i + 3}`])],
};
