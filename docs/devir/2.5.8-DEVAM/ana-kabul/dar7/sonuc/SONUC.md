# Altıncı bağımsız kontrolün sonucu (dar7; 02.01.2027)

Kapsam: S-258-111 … 121'in düzeltmeleri, Silineni Kurtarma, WhatsApp ve ekran işleri; altı inceleme, 22 bulgu. Hepsini ana oturum kendi koşusunda yeniden üretti. Tam metinler `sonuc.json`.
Sütunlar: **Sınıf** inceleyenindir. Karar: **DÜZELTİLDİ** = bu turun ya da onaylı işin eksik yeri · **SORULDU** = üç şıkla soruldu (docs/devir/2.5.8-SORULAR-13.md), yanıtı yanında · **BİLİNEN SINIR** = teslim notuna yazılır.
Düzeltmelerin commit'leri ve sınamaları iş listesindeki "DÜZELTME TURU YAZILDI" kaydında.

| Bulgu | Konu | Sınıf | Karar |
|---|---|---|---|
| degersiz 1 | Geçmiş tarihle girilen şüpheli kayıtta, kaydın gününden SONRA kesilmiş eşit tutarlı fatura kaydın sayılıyor: değersiz tutar ve KDV payı yanlış faturadan | ORTA | SORULDU: S-258-128 = A, düzeltildi |
| degersiz 2 | Kısmen değersiz yazılıp şüpheliden çıkarılan faturanın kalanı yeniden şüpheliye alınıp değersiz yazılınca tutar öbür faturadan düşüyor | ORTA | SORULDU: S-258-128 = A, düzeltildi |
| degersiz 3 | Yarısı ödenmiş, yarısı değersiz yazılmış satışın malı stoktan dönünce, müşterinin vadesi daha önce gelen başka borcu varsa program durmuyor | ORTA | SORULDU: S-258-128 = A, düzeltildi |
| alacak-indirim 1 | Borcunu aynı gün cari kartından ödeyen müşteriye peşin satışta düğme 0 yazıyor: "carinin avansı karşılıyor" | YÜKSEK | SORULDU: S-258-124 = A, düzeltildi |
| alacak-indirim 2 | İndirimli taksitli satıştan bir kısım mal iade edilince sonraki fatura yine "200 açık" kalıyor, düğme 200 fazla yazıyor, kapatma yolu yok | ORTA | SORULDU: S-258-129 = C, BİLİNEN SINIR |
| alacak-indirim 3 | Alışla Mahsup Et yapılmış fatura Düzenle'de açılınca "Kalanın Tamamını" mahsup edilen tutarı yeniden istiyor | ORTA | SORULDU: S-258-132 = A, düzeltildi |
| duzeltmeler 1 | İki ayrı tekrar (Kira ve Aidat) yeni yılda tek faturada birleştirilmişse eskileri durmuyor: her ay aynı kalem iki kez taslak geliyor | ORTA | SORULDU: S-258-130 = A, düzeltildi |
| duzeltmeler 2 | Aynı adlı iki işten biri açıklamasızsa, açıklaması bire bir aynı olan yenilenmiş iş bile durmuyor | ORTA | SORULDU: S-258-130 = A, düzeltildi |
| duzeltmeler 3 | Aynı adlı iki daireden yalnız biri yenilenmiş, onun sonraki taslağına da Tekrarla denmişse öbür dairenin kirası sessizce duruyor | ORTA | SORULDU: S-258-130 = A, düzeltildi |
| duzeltmeler 4 | Eski tekrarın Ocak taslağı başka müşteriye çevrilip kesilmişse yanlış müşterinin kirası duruyor, uyarıda da yanlış ad yazıyor | ORTA | SORULDU: S-258-130 = A, düzeltildi |
| duzeltmeler 5 | Önünde 5 ile başlayan sıra no duran Türk cebi yurt dışı numara sanılıyor: cari WhatsApp'ta yanlış numara geçerli görünüyor | ORTA | SORULDU: S-258-131 = C, BİLİNEN SINIR |
| duzeltmeler 6 | Kayıt Notları ve Görevler raporunda kişi, ikinci sütunu banka olan ya da Adı / Soyadı ayrı tutulan tabloda hâlâ eksik | DÜŞÜK | DÜZELTİLDİ (S-258-106'nın eksik yeri) |
| kurtarma 1 | B1 · Silinen fatura, taksitlendirildiği Mevcut Borç kartı eski tutarına sığmıyorsa hiç dönmüyor; ileti faturayı değil kartı anlatıp yanlış yol söylüyor, "Hepsini Geri Yükle"de kendi engeli olmayan belge de kalıyor | ORTA | DÜZELTİLDİ (kurtarma-7) |
| kurtarma 2 | B3 · Devredilmiş dosyada geçen yılın kapanmış belgesiyle mahsuplu yeni yıl faturası silinip hemen geri yüklenince mahsup kayboluyor | ORTA | DÜZELTİLDİ (kurtarma-7) |
| kurtarma 3 | B2 · Mahsuplu iki fatura tek tek silinip silme sırasıyla geri yüklenince mahsup kayboluyor; ileti "bu arada değişti" diyor, karşı faturanın silinmiş olduğunu söylemiyor | ORTA | DÜZELTİLDİ (kurtarma-7) |
| kurtarma 4 | B6 · Mahsuplu satış silinmişken karşı alış bağlı çek / senetle ödenmişse satış dönünce mahsup da kuruluyor, kullanıcının bağladığı senet sessizce o faturayı kapatmaz oluyor | ORTA | DÜZELTİLDİ (kurtarma-7) |
| kurtarma 5 | B4 · Devirden önce kaldırılan mahsup yeni yılda geri yüklenmek istenince neden yanlış yazılıyor | DÜŞÜK | DÜZELTİLDİ (kurtarma-7) |
| kurtarma 6 | B5 · Çok belgeli "Hepsini Geri Yükle" tek istekle gidiyor; 30 saniyeyi aşınca ekran hata veriyor, hangi belgenin dönemediği gösterilmiyor | DÜŞÜK | DÜZELTİLDİ (kurtarma-7) |
| kart-iade 1 | Yıl kapandıktan sonra, İKİ faturası bir taksit kartında olan müşteriden gelen mal iadesi kendi kartından değil, başka işin taksidinden düşüyor | YÜKSEK | SORULDU: S-258-125 = A, düzeltildi |
| kart-iade 2 | Mal iadesinden sonra büyütülen fatura bir kez daha düzeltilince (ya da iadeden önceki yanlış ödeme silinince) iade yeni baştan artan kısma yazılıyor; gecikmiş borç eksik çıkıyor (2.5.7'de doğruydu) | ORTA | DÜZELTİLDİ (S-258-113'ün kendi gerilemesi) |
| kart-iade 3 | İki faturalı kart açıldıktan sonra müşteriye GELEN eski tarihli borç (başka müşteriden düzeltilen stok satışı, Silinenler'den dönen borç) kartın içine giriyor, kendi vadesinde gecikmiş görünmüyor | ORTA | SORULDU: S-258-126 = A, düzeltildi |
| ekran 1 | Faturaya bağlı tahsilat silinip devirden sonra geri yüklenince öbür faturaya düşüyor; Gecikmiş Borç 500 yerine 100 görünüyor ve yeni söz nedeni yanlış anlatıyor | ORTA | SORULDU: S-258-127 = A, düzeltildi |

Kontrolden sonra, yedinci kontrolün kapsamına girenler: hem alınan hem satılan cari (S-258-122 = A), bu tablodaki düzeltmeler, düğmenin "Kalan tutar yok" sözü ve 114 ile 122'nin birleşiminden gelen gerileme.
