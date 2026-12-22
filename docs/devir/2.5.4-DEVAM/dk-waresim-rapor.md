GERİLEME / KARARA AYKIRI bulgu VAR (taslak; koşular sürüyor)

## Bulgu 1 — ORTA: aynı kayıt numarası iki tabloda varsa bir tablonun işaretleri öbür tabloda kendiliğinden işaretli gelir ve görsele yazılır
- Betik `/root/destek-ortam/dk-waresim/s1.mjs`, çıktı `cikti/s1.txt`, görüntü `cikti/s1/iki-sekme.png`.
- "2026/1" hem Satılık hem Kiralık'ta. Satılık'ta EV SAHİBİ ve TELEFON işaretlendi. Kiralık'taki 2026/1 kartında pencere İLK kez açıldı: iki alan işaretli geldi, "Gizli Ev Sahibi" ve "0500 777 66 55" görsele yazıldı. Kiralık'ın öbür kartında (2026/9) işaretli alan 0.
- Neden: client/assets/hof-doc-share.js:87 `satirOf` yalnız `__hofKey`'e bakıyor, açık sekmeye bakmıyor; `tab` ilk bulunan satırın sekmesi oluyor.
SÜREN KOŞU: s4 (kayıt silme, galeri, çok belge)
