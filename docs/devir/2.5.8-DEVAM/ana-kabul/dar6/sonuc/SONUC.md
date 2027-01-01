# Beşinci bağımsız kontrol dalgasının sonucu (01.01.2027)

Kapsam: S-258-98 … 110'un düzeltmeleri ve Değersiz paketi; yedi inceleme, 38 bulgu. Tam metinler `sonuc.json` (yapma telefon örnekleri maskelendi).
Sütunlar: **Sınıf** ve **Uç** inceleyenindir. Karar: **DÜZELTİLDİ** = bu turun ya da onaylı işin eksik yeri, ana oturum kendi koşusunda gördükten sonra düzeltti · **SORULDU** = üç şıkla soruldu, yanıtı yanında ·
**BİLİNEN SINIR** = teslim notuna yazılır. Düzeltmelerin sınamaları ve kanıtları iş listesinde (kayıtlar h22 … h49).

| Bulgu | Konu | Sınıf | Uç | Karar |
|---|---|---|---|---|
| degersiz 1 | Çıkmaz: kalanı şüpheliden çıkarılmış kayıtta programın yazdığı yol yürümüyor; iade, iptal, tutar düşürme ve borç silme tamamen kapanıyor | ORTA | hayır | DÜZELTİLDİ |
| degersiz 2 | Öbür kayıt şüpheliden çıkarıldıktan sonra yazılan Değersiz yine öbür faturadan düşüyor; iadenin üç adımı izlenince kullanıcının kendi örneği de bozuluyor | YÜKSEK | hayır | SORULDU: S-258-112 = A, düzeltildi; S-258-120 = A ile genişledi |
| degersiz 3 | Değersiz yazıldıktan sonra Mevcut Borç taksit kartı silinince ya da tutarı düşünce değersiz tutar öbür faturaya kayıyor | YÜKSEK | hayır | DÜZELTİLDİ |
| degersiz 4 | Silinen Değersiz satırı, borcu silindikten ya da faturası iptal edildikten sonra Silinenler'den geri yüklenebiliyor: öbür borç düşüyor, iptal faturanın KDV'si indiriliyor | ORTA | evet | DÜZELTİLDİ |
| degersiz 5 | Ödeme satırından doğan borç değersiz yazılmışken Ödeme silinebiliyor ya da düşürülebiliyor, öbür borç azalıyor | ORTA | evet | DÜZELTİLDİ |
| degersiz 6 | Stoktan açık hesap satış değersiz yazılmışken müşteri iadesi girilince öbür borç azalıyor | ORTA | hayır | SORULDU: S-258-116 = A, düzeltildi |
| degersiz 7 | Alacak Yaşlandırma, değersiz yazılan yeni borcu hâlâ açık sayıyor: eski borç yeni dilimde görünüyor | ORTA | evet | DÜZELTİLDİ |
| kart-borcu 1 | Borcu açılışta belli olmayan kart, sonradan değişen bir faturanın tutarı karta eşit düşünce o faturanın kartı oluyor; taksitlendirilmiş eski borç birden gecikmiş görünüyor | ORTA | evet | DÜZELTİLDİ |
| kart-borcu 2 | 2.5.7 ile devredilmiş dosyada Devri Yenile oturumunda fatura büyürse kart eski borcu yine içine alıyor (oturumda kartların borcu hiç yazılmıyor); devirli ≠ devirsiz | ORTA | hayır | DÜZELTİLDİ |
| kart-borcu 3 | İki borcu birden taşıyan kartta faturayı büyütüp geri düzeltmek taksiti kalıcı küçültüyor; yalnız büyütünce artan kısım kendi vadesinde gecikmiş görünmüyor | ORTA | hayır | SORULDU: S-258-113 = A, düzeltildi |
| kart-borcu 4 | 2.5.7'de silinmiş kart güncellemeden sonra geri yüklenince borcu yazılmıyor; fatura büyüyünce eski borcun gecikmesi kayboluyor | ORTA | evet | DÜZELTİLDİ |
| kart-borcu 5 | Yüzlerce mal iadesi olan müşteride bir kaydı silmek saniyelerce sürüyor | DÜŞÜK | evet | BİLİNEN SINIR (300 stok iadeli müşteride kayıt silme ~3,7 sn; uç) |
| rapor 1 | Mizan'da Tüm Zamanlar seçiliyken satırın "Büyük Defter" düğmesi, açılan raporun Başlangıç kutusuna 01.01.1976 yazıyor | DÜŞÜK | hayır | DÜZELTİLDİ |
| indirim-kapora 1 | Açılış bakiyesinden gelen avans "Kalanın Tamamını Tahsil Et / Öde"de artık düşülmüyor | YÜKSEK | hayır | SORULDU: S-258-111 = A, düzeltildi |
| indirim-kapora 2 | Kaporalı taksitli satış yıl sonu devrinden sonra karttan indirim kabul etmiyor; cümlenin gösterdiği yol çıkmaz | ORTA | hayır | DÜZELTİLDİ |
| indirim-kapora 3 | Bir kapora iki taksitli kartta birden düşülüyor; Gecikmiş fazla çıkıyor | ORTA | evet | SORULDU: S-258-115 = C, uç durum, böyle kalır |
| indirim-kapora 4 | Kartı ve borcu silinmiş indirim Silinenler'den geri gelince müşterinin başka borcundan düşüyor | ORTA | evet | DÜZELTİLDİ |
| indirim-kapora 5 | "Açık" yapılıp yeniden taksitlenen faturada silinmiş indirim geri gelmiyor; cümle duran kartı "silinmiş" diye anlatıyor | DÜŞÜK | evet | DÜZELTİLDİ |
| iki-kart 1 | Kilitli dönemdeki işe sonradan Mahsup Et yapılıp işin tamamı iade edilince öbür kartın Kalan'ı ve Gecikmiş Borç müşterinin borcunu aşıyor (tek kartlı işler; 2.5.7'de doğruydu) | YÜKSEK | hayır | DÜZELTİLDİ |
| iki-kart 2 | Silinen kart tahsilatı, araya iade girip kart yeniden ödenmişse Silinenler'den sorusuz geri geliyor; para iki kez yazılıyor (tek kartlı müşteride gerileme) | ORTA | hayır | DÜZELTİLDİ |
| iki-kart 3 | Yıl kapandıktan sonra önce tahsilat, sonra iade gelince iki işin kartlarının Kalan'ı ve Gecikmiş Borç yanlış (tek kartlı işler) | ORTA | hayır | SORULDU: S-258-114 = A (birinci örnek), düzeltildi |
| iki-kart 4 | Bir kısmı taksitlere bölünmemiş kartta yıl kapandıktan sonraki iade vadesi geçmiş taksitten değil bölünmemiş kısımdan düşüyor; Gecikmiş Borç fazla (tek kart, tek iş) | ORTA | hayır | SORULDU: S-258-114 = A (ikinci örnek), uç durum, böyle kalır |
| iki-kart 5 | Taksit hem karttan hem cariden alınan parayla kapanmışsa, yıl kapandıktan sonraki iade cariden alınan parayı öbür işe kaydırıyor | ORTA | hayır | SORULDU: S-258-114 = A (üçüncü örnek), uç durum, böyle kalır |
| iki-kart 6 | Kapanmış yıldaki işe yeni yılda iade gelince aynı para iki kartta birden Ödenen görünüyor (tek kartlı işler) | ORTA | hayır | BİLİNEN SINIR (KS41-2 = B) |
| iki-kart 7 | Faturasız (stoktan) iade, iki karta bölünmüş işte kartların açılış sırasına göre düşüyor | ORTA | evet | BİLİNEN SINIR (S-258-100'ün ucu) |
| iki-kart 8 | Silinmiş kart tahsilatı iadeden sonra geri yüklenince Ödenen iki kez sayılıyor | DÜŞÜK | evet | BİLİNEN SINIR (S-258-100'ün ucu) |
| iki-kart 9 | Dönem Kilidi'ni kaldırmak ve yeniden koymak çok iadeli dosyada saniyeler sürüyor | DÜŞÜK | evet | BİLİNEN SINIR (250 müşteride 3,8 / 3,1 sn; seyrek iş) |
| telefon 1 | Cari telefon kutusunda "+"sız sabit hat / T.C. no / sıra no ile Türk cebi birlikte yazılıysa toplu WhatsApp ve otomatik gönderim yabancı bir numaraya açılıyor | YÜKSEK | hayır | DÜZELTİLDİ |
| telefon 2 | Avusturya / Almanya'nın kısa numarasında boşluklu tireyle yazılan not (" - 2. hat", " - 12") numaraya ekleniyor; 2.5.7'de kartta doğruydu | ORTA | evet | DÜZELTİLDİ |
| telefon 3 | Yurt dışı numaranın arkasında boşlukla yazılan kısa sayı (" 2. hat", " 2", " 12", " 250 TL") numaraya ekleniyor | ORTA | evet | BİLİNEN SINIR (S-258-103'ün yazılı sınırı) |
| telefon 4 | Kayıt Notları ve Görevler raporu, adı sonradan yazılan kişiyi telefonuyla gösteriyor (S-258-106 eksik kalmış) | DÜŞÜK | hayır | DÜZELTİLDİ |
| telefon 5 | Aylık listeyi iki sayfada tutan ofiste Kayıt Notları raporu saniyelerce bekletiyor | ORTA | hayır | DÜZELTİLDİ |
| telefon 6 | Teklif kabulünde eğik çizgili Alman numarası, telefonu "123 45 67" olan başka müşteriyi "telefonu aynı" diye önertiyor | DÜŞÜK | evet | DÜZELTİLDİ |
| tekrar 1 | Aynı adlı iki daireden yalnız biri yenilenmişken Tekrarla durdurulup yeniden açılmışsa öbür dairenin tekrarı da duruyor; kira taslağı hiç gelmiyor ve program 'yenisi sürüyor' diyor | ORTA | evet | DÜZELTİLDİ |
| tekrar 2 | Müşterinin iki işi birbirini içeriyorsa (Kira ile Kira + Aidat) ikisi de yenilense bile biri her ay iki taslak veriyor | ORTA | hayır | DÜZELTİLDİ |
| tekrar 3 | Faturası iptal edilmiş ama tekrarı süren kayıt karara girmiyor: eski ve yeni tekrar birlikte çalışıyor, her ay iki taslak | ORTA | evet | DÜZELTİLDİ |
| tekrar 4 | İki kez devredilmiş dosyada ilk devirden sonra yeniden kurulan tekrar da 'eski' sayılıyor: her ay iki taslak | ORTA | evet | DÜZELTİLDİ |
| tekrar 5 | Kalem adındaki dönem yaygın yazımlarla yazılmışsa (2026/12, 12. Ay, 12/26, Aralık'26, yalnız 'Aralık 2026') aynı kalem tanınmıyor: her ay iki taslak | ORTA | hayır | DÜZELTİLDİ |
