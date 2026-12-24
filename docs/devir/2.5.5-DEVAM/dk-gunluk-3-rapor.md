YÜKSEK / ORTA bulgu VAR (ara kayıt; koşular sürüyor)

## Bulgular
B1 (G3; YÜKSEK adayı) — Durağın yazdığı yolla biten 1. yenilemeden sonra, 2. yenilemede aynı ürünün bir Aralık alışı iptal edilince oturumda GERİ ALINMIŞ elle fiyatlar yeni yılın fiyatının üstüne yürüyor. Gözlenen: ocak alışı 150 iken, yanlış Aralık alışı (1.000) 2. oturumda iptal → yeni yılın kartı 150 → 1.000 (`devir.mjs`).
B2 (G3; ORTA) — Alışı iptal + elle 95 + elle geri 100 (iptalden sonra, elle yazmadan önceki fiyat): durak kalkmıyor; yalnız iptal edilen yanlış fiyat (1.000) yazılınca kalkıyor.
B3 (G4; ORTA) — İki sekme: birincide gidemeyen yazıyla AYNI yazı ikinci sekmede yazılınca "Görüşme notu kaydedildi; tüm bilgisayarlarda görünür." çıkıyor, merkezde eski not duruyor (ekran-yeni/N1.png).
B4 (S-255-18; fark ÖNCESİNDE de var, f3391ed58 aynı) — 2.5.1'de yazılmış alışlar: ilk üründe iptal fiyatı geri alıyor (1.000→100), ikinci ve üçüncü üründe almıyor (1.000→1.000) (`begin.mjs`).
## SÜREN KOŞU
devir2 (en küçük örnek, eski ↔ yeni), not-yeni2, not-eski, para üreteci (ikiz / eski / fark)
