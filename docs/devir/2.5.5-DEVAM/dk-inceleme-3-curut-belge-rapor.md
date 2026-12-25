HÜKÜM: iki bulgu da DOĞRULANDI (ORTA, ORTA). Yalnız cümle düzeltmesi gerekir; ikisinde de programın davranışı yazılı karara / bilinen sınıra uygun.

Taban 869a7c801; karşılaştırma v2.5.4 (ayrı kopya). Kendi betiklerim `/root/destek-ortam/dk-inceleme-3/curut-belge/` (stok.mjs, stok2.mjs, kisi.mjs; üç koşu çıkış 0). Bulguyu yazanın betiği ve raporu açılmadı.

## 1. Ocak'ta girilen alış da Alış Fiyatı'nı değiştirir — DOĞRULANDI
W: Aralık'ta faturasız giriş 10 × 50; 04.01 alış faturası 5 × 80; 08.01 devir. Doğrusu 500 (S-D4B1-1 = A: 31.12'deki kart fiyatı).

| Sıra | W'nin açılışı |
|---|---|
| Alış, sonra 31.12 kilidi | 800 (2.5.4: 800) |
| Kilit, alış, kilidi kaldır, yeniden koy | 800 |
| Ocak'ta faturasız stok girişi 80 (Kasa'dan ödemeli ya da ödemesiz), sonra kilit | 800 |
| Elle 80, sonra kilit (belgede yazılı durum) | 800 |
| Kilitsiz | 500 (2.5.4: 500) |
| Kilit, sonra alış | 500 |
| Alış, elle 50, kilit, elle 80 | 500 |

2026'da alış faturası ya da yıl içi açılış stoku olan ürün her sırada 500 (ağırlıklı ortalama). Ön izlemede fiyat uyarısı yok; ürünün değeri Modüller satırında 800 görünür.
2 şart: 2026'da yalnız faturasız girişli ürün + Ocak'ta farklı fiyatla alış, sonra kilit.
EK: önerilen cümle "alış faturası" diyor; faturasız Stok Girişi de fiyatı değiştiriyor (server/routes/stock.mjs:493, faturada :817). Cümle ikisini de anmalı: "alış faturalarını ve stok girişlerini".

## 2. Sadece Bakiyeyi Aktar ile 2.5.4 devrinde Devri Yenile düzeltmiyor — DOĞRULANDI
Ekim'de alınan 2.000, Kasım'da Alacak Yaz 3.000; 10.01 kutusuz ödeme 2.000; 15.01 Gider Ödemesi 3.000.

| Dosya | Gider | Bakiye |
|---|---|---|
| Devredilmemiş | 0 | 0 |
| 2.5.4, Borç ve Alacakları Aktar, Yenile yok | 2.000 | -2.000 |
| aynı, Yenile (ödemeden önce ya da sonra) | 0 | 0 |
| 2.5.4, Sadece Bakiyeyi Aktar, Yenile yok | 2.000 | -2.000 |
| aynı, Yenile (ödemeden önce ya da sonra) | 2.000 | -2.000 |
| 2.5.5, Sadece Bakiyeyi Aktar, Yenile yok / var | 2.000 | -2.000 |

4 şart. Sayı BİLİNEN SINIR; yanlış olan yalnız docs/2.5.5-DEGISIKLIKLER.md:178-179'daki çıkış yolu. Önerilen cümle doğru.

## DENENMEYEN
Ekran (tıklama), 002 şirketi, Excel'den ürün yüklemenin fiyat etkisi (stock.mjs:746 yalnız okundu), yanlış devrin sonradan Devri Yenile ile düzeltilmesi (1. bulgu).
