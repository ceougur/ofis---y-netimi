YÜKSEK / ORTA VAR (2) — ara rapor, inceleme sürüyor

# para1 — mali müşavir gözü (ace3aad17)

## BULGULAR

### B1 · ORTA · Alış faturası silinince / iptal edilince ürünün Alış Fiyatı silinen faturadaki yanlış fiyatta kalıyor
- Ekran: Fatura → Sil (İptal Et) · Stok kartı · Stok Durumu · Ürün Bazında Satış ve Kârlılık.
- Adımlar (21.11.2026): DET3 21 adet, Alış Fiyatı 99,10 (son geçerli alış). Vadi İçecek'e Stoğa Mal Alışı V-61: DET3 6 adet, birim fiyat yanlışlıkla 971 →
  Faturayı Kaydet → aynı kartta Sil. Sonra Işık Yurt'a DET3 2 adet satış.
- Beklenen: silme penceresi "Bütün etkileri birlikte geri alınır (stok, …)" diyor → Alış Fiyatı 99,10, stok değeri 21 × 99,10 = 2.081,10; satışın maliyeti 198,20.
- Görülen: adet 21'e döner ama Alış Fiyatı 971,00 kalır, stok değeri 20.391,00 (fark 18.309,90); hareketlerde 971'lik satır yoktur, nereden geldiği görülmez.
  Sonraki satışın maliyeti 2 × 971 = 1.942 yazılır; kârlılıkta DET3 kârı −1.233,12 ve satışa DONAR.
- Düzenle ile fiyat düzeltilince (971 → 99,10) Alış Fiyatı doğru düzelir; yalnız Sil ve İptal Et geri çevirmez.
- 2.5.3: AYNI (öğe: 21 × 99,10 = 2.081,10 → sil → 21 × 971 = 20.391; iptal de aynı). Yayında da var.
- Ne sıklıkta: yanlış fiyatlı alış silinince / iptal edilince — ayda bir düzeyinde (her silinen alışta, fiyat öncekinden farklıysa).
- Etkisi: stok değeri (Stok, Stok Durumu, Kategoriye Göre Stok Değeri), satış ekranındaki Maliyet, sonraki satışların kârı. Mizan, cari, KDV, stok ADEDİ doğru.
- En küçük öneri: silme / iptalde ürünün Alış Fiyatı hâlâ bu faturanın yazdığı değerse, kalan son geçerli alışın (yoksa faturadan önceki) fiyatına dönsün.
- Resim: s10-para1-kanit/b1-karlilik.jpg

### B2 · ORTA · Taksitli faturanın tutarı düzeltilince taksit kartı baştan açılıyor: elle verilen vade, kart notu, grup, sıra no, telefon sessizce siliniyor
- Ekran: Fatura → Düzenle (Taksitlendir seçili) · Taksit kartı.
- Adımlar (05.12.2026): Ege Lokanta'ya DET3 5 × 139,99 satış, 3 taksit, ilk vade 12.12 (839,94). Taksit kartında 2. taksit ✎: vade 12.01 → 25.01.2027, tutar 179,98,
  açıklama "söz verdi"; 3. taksit 379,98; kart Düzenle → Bilgi Notu "kefil: Ali". Sonra faturada yalnız birim fiyat 139,99 → 141,99 → Değişiklikleri Kaydet.
- Beklenen: yalnız tutar etkisi (+12,00); müşteriyle konuşulan 25.01 vadesi, not, grup, sıra no, telefon kalır ya da onay penceresi bunların silineceğini söyler.
- Görülen: taksitler 283,98 × 3, 2. taksit yine 12.01.2027; "söz verdi" ve "kefil: Ali" yok. API ile ikinci örnekte grup "Servis A" → boş, sıra no 77 → 9, telefon → boş.
  Onay penceresi yalnız "taksit … kayıtları geri alınır, yenileri yazılır" diyor; elle verilen vadenin / notun gideceğini söylemiyor.
- Dokunmadan ve yalnız fatura notu değişince kart KORUNUR (0 fark); yalnız tutar değişince kaybolur. Karttan tahsilat alınmışsa Düzenle zaten kapalıdır.
- 2.5.3: AYNI (aynı adımlar API ile iki sürümde yan yana). Yayında da var.
- Ne sıklıkta: ayda bir ya da daha seyrek (taksitli fatura + kartı elle düzenlenmiş + sonra faturanın kalemi / tutarı düzeltilmiş + henüz tahsilat yok).
- Etkisi: Gecikmiş Borç / takvim / Ödeme Hatırlatma günü yanlış vadeyle çıkar; grup boşalınca Grup Bazında Tahsilat'ta yer değiştirir. Bakiye ve defter doğru.
- En küçük öneri: kart kimlik bilgileri (not, grup, alt grup, sıra no, telefon, tablodaki kayıt) her durumda taşınsın. Taksit satırları için KULLANICIYA SORULMALI:
  (A) taksit sayısı / ilk vade / aralık değişmediyse elle verilen vadeler ve açıklamalar kalsın, fark son açık taksite yazılsın — ÖNERİ; örnekte 279,98 · 179,98 (25.01) · 391,98;
  (B) bugünkü gibi eşit bölünsün ama onay penceresi "elle verdiğiniz vadeler silinecek" desin; örnekte 283,98 × 3.
- Resim: s10-para1-kanit/b2-kart-once-sonra.jpg (üst: önce, alt: fiyat değişince)
