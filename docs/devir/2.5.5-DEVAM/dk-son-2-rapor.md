YÜKSEK / ORTA bulgu VAR (taslak; sürüyor)

Betikler: /root/destek-ortam/dk-son-2/betik/ (uretec.mjs, yenile.mjs, elle.mjs); çıktılar aynı klasörde *.txt.

## Bulgular (taslak)
- B1 ORTA (A2, A4) — 2.5.1'de yazılmış yanlış alış (1.000), 2.5.1 ya da 2.5.4'te iptal; sonraki 110'luk alış 2.5.5'te iptal edilince kart 100 yerine 1.000 (elle.mjs E1a, E1b, E1x). Önceki kodda da aynı; 2.5.4'te kart 110 kalırdı.
- B2 ORTA (A2, A3) — 2.5.4 ile devredilmiş dosya: 2.5.5'te düşen iptal edilmiş fiyat (1.000 → 90) Devri Yenile'den sonra geri gelir (elle.mjs E2).
- B3 ORTA (A3) — devirden önce girilmiş ocak alışı yeni yılda iptal edildiyse, Devri Yenile'de eklenen aralık alışının fiyatı karta geçmez (80, beklenen 95; elle.mjs E3).
SÜREN KOŞU: yenile.mjs tohum 10+; sırada S1, N1, A4.
