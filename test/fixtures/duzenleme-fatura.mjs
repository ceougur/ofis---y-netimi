// DOKUNMADAN KAYDET listesi: fatura (test/duzenleme-pencereleri.test.mjs okur). Satır: { dosya, pencere, adim } ya da { dosya, pencere, neden }; cagri: satırın kapsadığı PUT / PATCH / edit çağrısı (yoksa 1;
// başka yolla kaydeden pencerede 0).
const dosya = "hof-invoices.js";
export const PENCERELER = [
  { dosya, pencere: "Kaydedilmiş belge › Düzenle (POST …/edit)", adim: "fatura-duzenle" },
  { dosya, pencere: "Kaydedilmiş belge › Düzenle: çek kartı, stok fiyatı, cari ya da firma bilgisi sonradan değişmiş", adim: "fatura-duzenle-sonradan-degisen", cagri: 0 },
  { dosya, pencere: "Kaydedilmiş belge › Düzenle: e-Belge (Gönderilecekler)", adim: "fatura-duzenle-ebelge", cagri: 0 },
  { dosya, pencere: "Kaydedilmiş belge › Düzenle: yıl sonu devrinden sonra", adim: "fatura-duzenle-devirli", cagri: 0 },
  { dosya, pencere: "Kaydedilmiş belge › Düzenle: cari, taksit kartı ya da Banka'dan açılan kart", adim: "fatura-acan-yollar", cagri: 0 },
  { dosya, pencere: "Kaydedilmiş belge › Düzenle: yetkisi az kullanıcı", adim: "yetkisi-az-kullanici", cagri: 0 },
  { dosya, pencere: "Taslak › Düzenle ve Kaydet › Taslak Olarak Kaydet (PUT)", adim: "taslak-kaydet" },
  { dosya, pencere: "Fatura Ayarları (PUT …/settings)", adim: "fatura-ayarlari" },
  { dosya, pencere: "e-Dönüşüm ve Entegrasyon Ayarları (PUT …/settings)", adim: "entegrator-ayarlari" },
  { dosya: "hof-teklif.js", pencere: "Teklif › Düzenle (PUT offers/:id)", adim: "teklif-duzenle" },
  { dosya: "hof-teklif.js", pencere: "Sipariş › Düzenle (PUT offers/:id)", adim: "siparis-duzenle", cagri: 0 },
  { dosya: "hof-teklif.js", pencere: "Teklif Ayarları (PUT offers/settings)", adim: "teklif-ayarlari" },
  { dosya: "hof-teklif.js", pencere: "Teklif Kabul Edildi", neden: "Düzenleme penceresi değildir: teklifi değiştirmez, yeni sipariş açar (POST …/accept).", cagri: 0 },
  { dosya, pencere: "Tahsilat Ekle / Ödeme Yap", neden: "Yeni kayıt açar (POST accounts/:id/entries); kaydedilmiş tahsilatın düzenlemesi cari kartındadır (para listesi).", cagri: 0 },
  { dosya, pencere: "Mahsup Et", neden: "Yeni mahsup fişi açar (POST …/offsets); mahsup düzenlenmez, yalnız kaldırılır.", cagri: 0 },
  { dosya, pencere: "Faturayı Tekrarla", neden: "Her açılışta yeni emir kurar (POST …/repeat); kayıtlı emri düzenleyen pencere yok, Tekrarı Durdur var.", cagri: 0 },
  { dosya, pencere: "İptal Et / Yalnız Programda İptal / Sil", neden: "Onay penceresidir; kaydın alanlarını düzenlemez.", cagri: 0 },
  { dosya, pencere: "Gelen e-Fatura: Alış Faturası Olarak Al / Yok Say", neden: "Düzenleme penceresi değildir: taslak açar ya da durum yazar (POST); açtığı taslak 'taslak-kaydet' yolundan düzenlenir.", cagri: 0 },
];
