YÜKSEK / ORTA VAR (3: 1 YÜKSEK, 2 ORTA)

# UX-255 — 2.5.5 son adayı (t255-aday = yerel aday), arayüz ve kullanılabilirlik (tek tur, 25.12.2026)

## Bulgular (resimler: ux-255-kanit/)
**Y-1 YÜKSEK (veri kaybı) — Görüşme Notu: ikinci kişi birincinin notunu uyarısız siliyor.** 03.11.2026, icra dosyaları sayfası, iki tarayıcı (yönetici P, uzman U). İkisi de 2026/1205'i açar, not "İlk not". P " +P eki" ekler, Notu Kaydet.
4 sn sonra U'da kutu hâlâ "İlk not"; U " +U eki" ekler, Notu Kaydet → "Görüşme notu kaydedildi; tüm bilgisayarlarda görünür". Kalan: "İlk not +U eki"; P'ninki yok, uyarı yok (08). Boş kayıtta iki ayrı sırayla da aynı (1201–1203).
Beklenen: 2.5.5-DEGISIKLIKLER §9 "onun notu silinmez, size haber verilir"; kılavuz s. 6 "kaydedilmedi". İstek yalnız {"note": …} taşıyor, sunucu 200 dönüyor. Değişiklik Geçmişi eski metni göstermiyor.
2.5.4'te de not siliniyor; 2.5.5 düzeldiğini yazıyor. Öneri: kartta okunan notun sürümü gönderilsin, farklıysa kaydedilmesin. (Kopuk bağlantı ve dokunulmamış kutu doğru çalışıyor.)

**O-1 ORTA — Değersiz Alacak Yaz: KDV Payı kutusu, yanlış tarih düzeltilince boş kalıyor.** 02.11.2026: 10.080 TL fatura (KDV 1.680), Şüpheli Alacağa Al, Değersiz Alacak Yaz, kutuyu işaretle, Tarih'e 02.12.2026 yaz, Tab, Tarih'i 02.11.2026 yap.
Beklenen: işaret döner ya da kaldırıldığı yazılır. Görülen: kutu kapanıp işareti kalkıyor (01), sonra açılıyor ama boş (02); bildirim yok. Yanlış tarihle kaydetmeyi deneyip düzeltince de aynı. Kutudan çıkmadan yavaş yazınca işaret duruyor.
Etki: fark edilmezse 1.680 TL indirilecek KDV yazılmaz. Hafifleten: kutu boş görünür, onay penceresi payı anmaz. Bu sürüm getirdi (kutu yeni). Öneri: işaret saklansın, kutu açılınca geri konsun.

**O-2 ORTA — Taksit + Tahsilat formu, Alacak Yaz / alışla kapananı düşmeden öneriyor.** 02.11.2026: 700 TL, 7 × 100 kart; aynı kişiden 110 TL alış. Kart: Kalan 590, 1. taksit Ödendi (04). Form: "kalanı 700 · sıradaki 1. taksit 100", kutuda 100 (05).
700 yazılınca Kalanı Aşan Tutar sorusu çıkmadı, cari 110 alacaklı kaldı. 900'lük kart + 100 indirimde form 900 / 300, kart 800 / 200. Kılavuz s. 20 "Kalandan fazla tahsilatta program sorar" diyor.
2.5.4'te form aynı (yan yana denendi); orada kart da 700 yazıyordu. Kapama kuralı: KULLANICIYA SORULMALI.

## KULLANICIYA SORULMALI
700 TL'lik taksit kartı olan müşteriden 110 TL'lik mal aldınız; kart Kalan 590 yazıyor. + Tahsilat neyi önersin? A) Kalan'ı: 590, sıradaki açık taksit 90; 590'ı aşınca sorsun (ÖNERİ). B) Bugünkü gibi 700 / 100; alış ayrı alacak kalsın, form nedenini yazsın.

## DÜŞÜK
Görünüm: Büyük Defter'de 1366 × 768 tam ekranda satır alanı 58 px, "Dönem Toplamı / Dönem Sonu Bakiyesi" kesik (03); 390 px'te Taksitler'in "Tümü" düğmesi 6 px taşıyor (16); Sistem → Ofis Adı'nın Kaydet'i kutuyla hizasız (17).
Söz: "Kesin Değil" nedenleri nereye gidileceğini yazmıyor; Büyük Defter'de gider satırında cari ve gider türü yok; mahsuplu geçen yıl faturasında "Sil kapalı… İptal Et'i kullanın" diyor, İptal Et de duruyor;
yeni kart formu 900 dolduruyor, sınır 600'ü ancak kaydedince söylüyor; toplu karşılıkta neden yalnız "Müşteri carisi"; telefonda gidere kaç TL yazılacağı söylenmiyor; taksitteki faturada "Mahsup Et" deniyor, düğme yok;
Tahsilat Ekle'deki "Müşterinin borcu…" cümlesi kutunun altında değil üstteki paragrafta; yedek klasörü salt okunurken yalnız disk ve virüs tarayıcısı anılıyor.
Devir: Karşılığı Girilmemiş Ödeme gün ve ödeme tutarını yazmıyor (değişiklik belgesi yazdığını söylüyor); Devir Raporu'nda iç kimlik (plan-…, Veri Sürümü); durma sayacı 1 iken iki kutu. Görev listesinde kayıt adı yerine dosya no.
Yazım: Taksit Ekstresi PDF'inde "Taksit ekstresi, Toplam tutar, Tahsil edilen".

## İSTEK (madde · sonuç · resim)
1 Gider Ödemesi · iki ay iki yol aynı; 3.000 borç + 7.000 gider; hep işaretli, sil / geri yükle, toplu karşılık, telefon doğru · 09, 10, 15 — 2 Mali tablolar · elde hesapla aynı (satış 29.666,69; gider 274.500,01; kasa 727.500); PDF = Excel = ekran · 11
3 Fatura kartı · iptal günü, Sil nedeni, geçen yıl durması ve yolu, POS, taslak, iki pencere doğru · 12, 13 — 4 Alacak Yaz · soru ve KDV Özeti doğru; O-1 · 01, 02 — 5 Taksit · Kalan = satır toplamı, makbuz temiz; O-2 · 04, 05, 18
6 Devir · yedek alınamadı, iki durma nedeni ve yolları, kapalı kart yolu, 590 ayrımı doğru · 06, 07 — 7 Yetki · avukat ve personel 403 · 14 — 8 Küçük düzeltmeler · Y-1 dışında doğru · 08 — 9 Boş kurulum, Excel, 2.5.4 verisi · bakiye ve mizan aynı

## DERS 57 (hesaplanmış stil; hepsi DM Sans, uyuyor)
Gider Türü · Ödeme Yolu · 14 px / 44 / 1 px — Neden · Tutar · 14 / 44 / 1 — Büyük Defter Hesap · Tarih · 12,5 / 32 / 1 — Kayda Git · Büyük Defter düğmesi · 11 / 26 / 1 — Alacak Yaz ile Kapanan · Kalan kutusu · 11 / 106 / 1

## KILAVUZ
Gider Ödemesi, Sil mi İptal Et mi, Gelir Tablosu, Yıl Sonu Devri: adım, ad ve bakılan resimler ekranla aynı. AYNI DEĞİL: Görüşme notu (Y-1), "Kalandan fazla tahsilatta program sorar" (O-2).

## DOĞRULANMADI / DENENMEDİ
Lisans şeridi "yeni işlem yapılamaz" yazarken kayıt girilebildi: deneme ortamı farkı olabilir. Denenmedi: çekle ödenen giderin nedeni, Elle Onay'lı POS, 2.5.4 ile devredilmiş dosyada Devri Yenile, ikinci yıl devri, "Sadece Bakiyeyi Aktar",
karekodla eşlenmiş gerçek telefon (telefon ekranı ofis ağından açıldı), Windows, gerçek yazıcı. Türkçe tarih biçimi başsız tarayıcıda ABD düzeninde göründü (araç).
Okunan: ux-255-istem.txt, docs/2.5.5-DEGISIKLIKLER.md, kılavuz PDF'i. Yasak yollar okunmadı; sunucu günlüğündeki bir hata izinde üç kaynak dosya adı göründü, dosyalar açılmadı.
