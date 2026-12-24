YÜKSEK / ORTA bulgu VAR (taslak — koşular sürüyor)

# Dar kontrol — `gunluk` sunucu / para yarısı (348032878 ↔ t255-taban)

## B1 — YÜKSEK (P1; GERİLEME): iki kez düzeltilmiş alış iptal edilince kart ARA fiyata geçiyor
Kart 100 TL, 20 halı. 28 Aralık: alış 100 TL'den (kartın fiyatı) → Düzenle ile yanlışlıkla 1.000 → Düzenle ile geri 100 → fatura iptal.
- Eski kod: kart 100, stok değeri 2.000. **Yeni kod: kart 1.000, stok değeri 20.000** (iptalden hemen önce kart 100'dü).
- 100 → 1.000 → 900 düzeltilip iptal: eski 900, yeni 1.000 (doğrusu 100). Aynı hata, sonradan belgeye eklenen üründe de (eklendi 1.000 → 900 → iptal: yeni 1.000).
- Neden: server/lib/stock-price.mjs (b) adımı: belgenin İLK yazılışı fiyat satırı düşürmemişse (`ownFirst` yok) yalnız SON kendi satırı (`mark`) belgenin sayılıyor; ondan önceki Düzenle satırları
  "elle fiyat" gibi yürütülüyor ve son satır da o ara değere bağlanıyor. Betik: /root/destek-ortam/dk-gunluk-para/betik/p1b.mjs (a, b, h).

## B2 — önem sonra (P1): doğru alış, araya yanlış alış girdikten sonra düzeltilirse yeni fiyatı kaybolur
Doğru alış 100 → yanlış alış 1.000 → doğru alış 110'a düzeltildi → yanlış iptal: kart 100 (belge hiç yazılmamış olsaydı 110). Eski kod 1.000.

SÜREN KOŞU: P1 rastgele dizi (p1.mjs)
