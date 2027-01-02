# Yedinci bağımsız kontrolün sonucu (dar8; 02.01.2027)

Kapsam: S-258-122 ve 124 … 132'nin düzeltmeleri, Silineni Kurtarma'nın yedinci turu; üç inceleme, 17 bulgu. Hepsini ana oturum kendi koşusunda yeniden üretti. Tam metinler `sonuc.json`.
Sütunlar: **Sınıf** inceleyenindir. Karar: **DÜZELTİLDİ** = bu turun ya da onaylı işin eksik yeri / kendi gerilemesi · **SORULACAK** = üç şıkla sorulur (docs/devir/2.5.8-SORULAR-14.md) · **BİLİNEN SINIR** = teslim notuna yazılır.
h66 = ad828e493, h67 iş listesindeki kayıtta.

| Bulgu | Konu | Sınıf | Karar |
|---|---|---|---|
| kurtarma 1 | Ocakta kesilip geçen yılın belgesiyle mahsup edilen satış silinir, arada yıl devredilirse fatura Silinenler'den hiç geri yüklenemiyor | ORTA | DÜZELTİLDİ (h66) |
| kurtarma 2 | Hepsini Geri Yükle: öbür belge ikinci bir soru sorarken taksit kartı onayı hemen uygulanıyor, taksit kartı bir daha dönmüyor | ORTA | DÜZELTİLDİ (h66) |
| kurtarma 3 | Mahsuplu faturanın karşı belgesinde sonradan yazılmış iade ya da belgeyi aşan bağlı para varsa, silinip hemen geri yüklenen faturada mahsup dönmüyor; program 'bu arada değişti' diyor | ORTA | DÜZELTİLDİ (h66) |
| kurtarma 4 | Alacak Yaz / Borç Yaz satırıyla Mahsup Et yapılmış fatura Düzenle'de: 'Kalanın Tamamını' mahsup edilen kısmı yeniden istiyor | ORTA | DÜZELTİLDİ (h66) |
| kurtarma 5 | Kayıt Notları ve Görevler raporu: Adı ile Soyadı ayrı sütunda olan tabloda soyadı boş kurumun adı iki kez yazıyor | DÜŞÜK | DÜZELTİLDİ (h66; S-258-106'nın eksik yeri) |
| kart 1 | Müşteriye para (ya da çek) verilmişse ve o da taksit kartına alınmışsa kart bozuluyor; güncellemeyle mevcut müşterilerin kartı da bozuluyor | YÜKSEK | DÜZELTİLDİ (h66; S-258-126'nın kendi gerilemesi) |
| kart 2 | Kartta duran stok satışı yanlışlıkla silinip Silinenler'den geri yüklenince taksit kartı bozuluyor | ORTA | DÜZELTİLDİ (h66) |
| kart 3 | Yıl açıkken faturalardan birinden iade yapılmış iki faturalı kartta, yeni yıldaki iade kartından eksik düşüyor (S-258-125 eksik kaldı) | ORTA | SORULACAK: S-258-134 (125'in tek turu doldu; aday çözüm hazır) |
| kart 4 | Bir kısmı değersiz yazılmış stok satışının malı geri gelirken program gereksiz yere duruyor (devirden sonra ya da kalan borç başka borçla karta alınınca) | ORTA | DÜZELTİLDİ (h66; S-258-128'in kendi gerilemesi) |
| kart 5 | Hem satılan hem alınan müşteride, yeni yılda satış iadesi + faturaya bağlı tahsilat + alış iadesi birlikte olunca iade kendi kartından düşmüyor | ORTA | DÜZELTİLDİ (h67; 76 = A'nın gereği) |
| kart 6 | İki faturası İKİ karta bölünmüş müşteride yeni yıldaki iade hâlâ öbür işin taksidinden düşüyor | ORTA | SORULACAK: S-258-135, birinci satır (üç ağaçta aynı) |
| iki yönlü 1 | İki alış faturası aynı gün iki ayrı ödemeyle ödenince, vadesi gelmemiş satış alacağı 'gecikmiş' görünüyor (ters yönde borcumuz Vade Takip'ten kayboluyor) | YÜKSEK | SORULACAK: S-258-133 (S97 = A ile çakışıyor; aday çözüm hazır) |
| iki yönlü 2 | Kilitli ya da devredilmiş yılda faturalı iade, açık yılda da faturasız stoktan iade: tedarikçi tarafındaki alacağımızla eşleşmiyor, müşteriden fazla 'gecikmiş' isteniyor | YÜKSEK | DÜZELTİLDİ (h66): kart, takvim, Vade Takip; fatura listesi SORULACAK: S-258-135, ikinci satır |
| iki yönlü 3 | Satışın parası satışla AYNI GÜN alınmışsa ödenmiş satış yine 'gecikmiş' (122'nin birinci örneği eksik düzeliyor) | YÜKSEK | SORULACAK: S-258-133 (S97 = A ile çakışıyor; aday çözüm hazır) |
| iki yönlü 4 | Mevcut Borcu Taksitlendir kartı, müşteriye verdiğimiz parayı içine almıyor: taksitlendirilen borç aynı anda gecikmiş görünüyor (bu paketin değil, S-258-126 kodunun gerilemesi) | YÜKSEK | DÜZELTİLDİ (h66; kart bulgusu 1 ile aynı kök) |
| iki yönlü 5 | Yeni satıştan sonra gelen iade: aynı tutarda tahsilat Gecikmiş 0 verirken iade 3.000 gecikmiş gösteriyor (açık yıl) | ORTA | DÜZELTİLDİ (h66; S98 = A sırasıyla) |
| iki yönlü 6 | Faturasız stoktan iade, müşterinin sonraki alışverişini aşınca ödenmiş alış faturası takvimde 500 açık görünüyor | DÜŞÜK | SORULACAK: S-258-135, üçüncü satır (üç ağaçta aynı) |
