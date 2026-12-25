YÜKSEK YOK · ORTA bulgu VAR (V-1) — TASLAK

Kapsam: 8499a3f30 → 1cb3008b8, yalnız Ç, V, İ, C işleri; K2, K3, K4, K7, K10, T1. Betikler ve çıktılar: /root/destek-ortam/dk-inceleme-2/hesap/ (c.mjs, v.mjs, i.mjs, k.mjs; cikti/).

## V-1 (ORTA; K3'e aykırı: yalnız cümle değil, soru da değişti) — aylık stopajı olan ofiste cümle erken kalkıyor, her ay boş yere "Ödenecek Vergiyi Aşıyor" soruluyor
Kaç şart (3): (1) dosya 2.5.4 ile devredilmiş, Devri Yenile yapılmamış (GERÇEK sınıf); (2) Aralık'tan devreden stopaj borcu var; (3) yeni yılda da her ay stopajlı kira faturası var ve ödenen KDV'lerin
toplamı devreden borcu geçti (Şubat sonu). (2) ve (3) kiracı ofisin olağan ayları.
Adımlar (v.mjs V3b; devreden KDV 800 + stopaj 200; aylık kira 1.000, stopaj 200; aylık KDV 400): 26.01 stopaj 200 · 28.01 KDV 800 · 30.01 kira · 05.02 Ocak mahsubu 400 · 26.02 stopaj 200 · 27.02 kira ·
28.02 KDV 400 · 05.03 Şubat mahsubu 400 · 26.03 stopaj 200.
| An | önceki kod 8499a3f30 | yeni 1cb3008b8 | devredilmemiş ikiz (doğru) |
|---|---|---|---|
| 28.02 sonrası pencere | KDV 200, Muhtasar 0, "200 türlere ayrılmadı" | KDV 200, Muhtasar 0, cümle YOK | KDV 0, Muhtasar 200 |
| 26.03 stopaj 200 öde | sormaz | 409 tax-exceeds "Muhtasar ve Stopaj … 0,00 TL; ödenen 200,00 TL bu bakiyeyi aşıyor" | sormaz |
| 26.04 stopaj 200 öde | sormaz | yine sorar | sormaz |
Kira ayın 1'inde girilirse aynı soru 26.04'te çıkar (V3a). Toplam, Mizan 360 ve yazılan kayıt üçünde de doğru; çıkış "Yine de Kaydet" ya da Devri Yenile (V7: 500 / 150 diye doğru ayrılıyor).
Yer: server/routes/tax.mjs:109 (unsplit) → :116 (exceedsCheck, room = b.muhtasar + b.unsplit). Kök: Ocak'ta ödenen stopaj, yeni yılın kira stopajı girilmişse devredenden düşmüyor (lib/tax-shares.mjs:31
spreadUnsplit yalnız eksiye düşen kısmı alır); ödenen bütün KDV ise (yeni yılınki de) devredenden düşülüyor. Payın yanlış yerde kalması ESKİ, cümlenin ve sorusuz payın sıfırlanması YENİ.
En küçük düzeltme: devredenin stopaj payı ay sırasıyla ölçülsün — M ayında ödenen stopaj, M'den önceki ayların bu yılki stopajını aştığı kadar devredendendir (en büyük aşım alınır); V1 ve V3b'de ikizle aynı olur.
Bu yapılmayacaksa: exceedsCheck'te muhtasar payı eski ölçüyle (min(spread.left, max(0, kdv), toplam)) kalsın, yalnız cümle yeni ölçüyle yazılsın; o zaman V1'deki 400'lük olmayan stopaj sorulmaz.

## Ç — hücreler ve komşular (c.mjs; 1cb3008b8 / 8499a3f30 / v2.5.4)
Ç1: bakiye 700, Tahsil Edilen 100, Kalan 700. Ç2: bakiye 600, Kalan 600, Tahsil Edilen 180 (v2.5.4 aynı); yalnız not: Kalan 780, Tahsil Edilen 0. Bulgu yok.
