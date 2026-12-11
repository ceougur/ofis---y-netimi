# BKT-3 ekran yürüyüşü (ana oturum; 04.12.2026 06:47–07:04 UTC; betik `betik/yuruyus-bkt3.mjs.txt`; günlükler `ekran-yeni/yuruyus-yeni.log.txt`, `ekran-yeni/yuruyus-taban.log.txt`)

Senaryo (Bugün = 04.12.2026): Excel'den gelen açılışlı cari (Önceden Ödenen 300 + bugün nakit 200), yalnız açılışı olan cari (Önceden Ödenen 150, 1 geciken taksit), dün 50 + bugün 100 nakit ödeyen cari; ön koşul sayıları veri tabanından okundu (açılış 450, karttan nakit 200, cari nakit 100).
1. Cari Listesi → Tahsilat Dönemi Bugün: kart ₺750,00 · 3 cari; satırlar Veli 500 (Nakit 200 + Önceden Ödenen 300), Naci 100 (dünkü 50 girmez), Ayşe 150 (yalnız açılış); satırların toplamı = kart.
2. 'Bu Dönemde Ödeme Yapanlar' işaretli: 3 satır, yalnız açılışla ödemiş Ayşe görünür; kart yine ₺750,00.
3. Grup Özeti: A Grubu 600, Grupsuz 150 (işaretliyken de görünür — ORTA-2), TOPLAM 750 = kart; işaretsiz TOPLAM da 750.
4. 390 px genişlik: yatay taşma 0; sayfa hatası 0.

Sonuç: yeni kod 15 / 15 geçti; eski kod 7 / 15 (beklenen eski davranış: ₺300 · 2 cari, Ayşe 0, işaretli TOPLAM 600).
Ana oturum ekran görüntülerine BAKTI (01, 02, 03, 05): sayılar günlükle aynı, mantık boşluğu görülmedi.
Görünüm (ders 57): Tahsilat kartı komşu kartla aynı yazı ailesi / punto / yükseklik / çerçeve ("DM Sans", 16 px, 82 px, 1 px).
Denemeler: ilk deneme çıkış 1 (çıktı boş — nedeni okunamadı, ders 4); ikinci denemede dış süre sınırı ölçüm kilidi beklemesini de saydığı için 124; üçüncü denemede sınır kilidin içine alındı — geçerli koşu budur.
