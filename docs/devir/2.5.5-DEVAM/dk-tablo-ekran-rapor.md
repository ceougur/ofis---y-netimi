TASLAK — ORTA bulgu VAR (sürüyor)

Taban 1a52d95f9; eski t255-zemin. Betikler /root/destek-ortam/dk-tablo-ekran/{tohum,dosya,e1,e2}.mjs, çıktı log/.

- ORTA (S6): rapor hesaplanırken başka oturumun yazdığı kayıt için "Kayıtlar değişti" satırı çıkmıyor (ilk açılışta) ya da sonuç gelince siliniyor (Ön İzle); ekrandaki sayı eski. e2: ekranda 148.196.766,20, sunucuda 148.196.776,20, not yok. hof-report-center.js showChanged (preview yokken döner) + run() center.changed = false.
- ORTA (S6): KDV Mahsup Fişi kaydedilince (Bilanço 190/191/360/391 değişir) satır hiç çıkmıyor. e2 "KDV mahsubu 200 not 0"; öbür sekiz yazımda 1.
- ORTA (S1): Stok Hareketleri ve Çek / Senet Hareketleri PDF'inde TOPLAM etiketi kesik: "TOPLAM Satış İadesi" → "TOPLAM Satış", "TOPLAM Açılış Stoku" → "TOPLAM Açılış", "TOPLAM Karşılıksız / İade" → "TOPLAM Karşılıksız /".
- ORTA (S7): aynı iki raporda (ve dar pencerede Portföy) kaydırmalı tabloda TOPLAM satırları üst üste biner; yalnız sonuncu okunur (1440x620: 4 satırın dördü 655–714).
- ORTA (S7): 390 px'te Yevmiye ve Büyük Defter sayfası 717 px'e açılıyor (Hesap seçicisi), sağ taraf kesik.
SÜREN KOŞU: roller, arşiv, boş şirket, 120 sn, eski kod karşılaştırması.
