TASLAK — YÜKSEK / ORTA bulgu VAR (3 kesin; inceleme sürüyor). Betikler /root/destek-ortam/dk-gunluk-2/betik, ham çıktı aynı klasörün *.log dosyaları.

## B1 (K5; gerileme) — 'Aynı Kayıt İki Yerde Değişti' durağının yazdığı yol sonuç vermiyor
- Oturumda Halı 100 → 90, yeni yılda 140 (elle) ya da 160 (ocak alışı); Bitir durur (doğru). Cümledeki yol: oturumda fiyat 100'e geri alınır, Bitir'e yeniden basılır → bu kod YİNE durur; v2.5.4 biter (kart 140 / 160). Kalan tek yol Vazgeç: oturumun bütün düzeltmeleri gider.
- Neden: server/lib/devir/renew.mjs mergeCardPrices — durak, oturum kartının bugünkü fiyatına değil geçmişte elle satır OLMASINA bakıyor (iki elle satır, net fark yok). Kanıt: durak.mjs → durak.log.

## B2 (K2; 2.5.4'e göre gerileme) — aynı üründe son kalem bedelsizse (0 TL) alış fiyatı karta hiç yazılmıyor
- Kart 100; tek alışta 10 × 150 + 1 × 0 (mal fazlası). v2.5.4: Alış Fiyatı 150, değer 3.900, sonraki satışın birim maliyeti 150. Bu kod: 100 / 2.600 / 100. Kalemler ters sıradaysa ikisi de 150.
- Neden: server/routes/invoices.mjs lastLineOf — son kalem fiyatsızsa önceki fiyatlı kalem de yazılmıyor. Kanıt: bedelsiz.mjs → ikisi.log.

## B3 (K3; gerileme) — 2.5.4'te iki kalemle alınmış üründe, silinip geri yüklenen girişin fiyatı dönmüyor
- 2.5.4'te tek alışta 2 × 450 + 1 × 900; bu kodda giriş 335 → sil → Silinenler'den geri yükle: kart 900, değer 25.200 (beklenen 335 / 9.380). Gerçek saatle 5 denemenin 2'si (iki kalemin aynı milisaniyeye düştüğü alışlar). v2.5.4'te 5/5 335.
- Neden: server/routes/stock.mjs returnPrice eski satırlara sahip yazmıyor (settlePrices yok); geçmişin sonu 450, kart 900 olduğundan replayPrices karta dokunmuyor. Kanıt: ikikalem.mjs → ikisi.log.

SÜREN KOŞU: ikiz / eski / göç / Devri Yenile üreteçleri.
