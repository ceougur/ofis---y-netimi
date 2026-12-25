# TASLAK (sürüyor) — dar kontrol, fark 400441c28..8499a3f30
## V (bitti): V1, V2, V3 hücreleri tuttu (devirli = devirsiz; Sadece Bakiyeyi Aktar, Ocak'ta ters çevrilen Aralık ödemesi, yeniden kesilen Aralık mahsubu, Kasa'dan Diğer Vergi dahil)
- BULGU V-1 (aday, ORTA/DÜŞÜK): 2.5.4 ile devredilmiş, Devri Yenile yapılmamış dosyada geçen yılın 1.000'i (200 stopaj + 800 KDV) Ocak'ta TAMAMEN ödendikten sonra
  Ocak mahsubu (400 KDV) kesilince pencere "Geçen yıldan devreden 400,00 TL türlere ayrılmadı" yazar (devreden kalmadı) ve 400'lük Muhtasar ödemesini sormadan alır.
  server/routes/tax.mjs:110 `out.unsplit = min(spread.left, out.total)`: left ödenen KDV'yi düşmez.
