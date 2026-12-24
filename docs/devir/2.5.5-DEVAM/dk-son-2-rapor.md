YÜKSEK / ORTA bulgu VAR: 5 ORTA (B1–B3 alış fiyatı, B4 görüşme notu, B5 stok açılışı); YÜKSEK yok.

Kapsam ortada daraltıldı (ana oturum): alış fiyatı (A) sürümden çıkıyor; B1–B3 o ana kadarki hâliyle, fiyat koşuları bırakıldı. Kod t255-birlesim-3 = 7e184a2b3; önceki kod t255-birlesim-2 = 89abbb2ad.
Betik ve ham çıktı: /root/destek-ortam/dk-son-2/betik/{uretec,yenile,elle,not,stok,stok2,stok3}.mjs, /root/destek-ortam/dk-son-2/*.txt; resim resim-yeni/c2.png (bakıldı).

## Bulgular
- **B1 ORTA (A2, A4)** — 2.5.1: alış 100, yanlış alış 1.000; 1.000 2.5.1'de ya da 2.5.4'te iptal; 2.5.4'te 110 alış; bu kodla 110 iptal → kart 1.000, beklenen 100 (elle.mjs E1a, E1b; 110 bu kodla yazılıp silinince de E1x). Önceki kodda da 1.000. Neden: lib/stock-price.mjs ownOldRows / goneOwnerOf yalnız geçmişte SATIRI olan iptal edilmiş alışı tanır; geçmişten önce yazılanın satırı yok. Öneri: geçmişin ilk satırının eski fiyatı, iptal edilmiş belgeninkiyse duran son alışın fiyatından başla.
- **B2 ORTA (A2, A3)** — 2.5.4 ile devredilmiş dosya: aralıkta 90, 1.000 (2.5.4'te iptal, kart 1.000). Bu kodla ocakta 150 yazılıp iptal → 90 (doğru). Devri Yenile'de 90'lık alış 95'e düzeltilir ya da fiyatsız giriş eklenir → kart yine 1.000, beklenen 95 / 90 (E2). Tersi de var: ocakta 2.5.4 ile iptal edilmiş alışın fiyatı, oturumda alış silinince döner (yenile.mjs v2.5.4 tohum 20). Neden: renew.mjs mergeCardPrices VOID satırını bir dosyada düşmüşken öbüründen geri alır.
- **B3 ORTA (A3)** — ürün 80; devirden ÖNCE girilen ocak alışı 150, yeni yılda iptal (80); Yenile'de 31.12 tarihli 95 alışı eklenir → kart 80, beklenen 95; ocak alışı hiç olmayan üründe 95 (E3; bu kodla ve 2.5.4 ile devredilmiş dosyada; önceki kodda da). Neden: renew.mjs mergeCardPrices son koşulu, ürünün yeni yılda satırı kalmayınca `base.price` ile karşılaştırıyor.
- **B4 ORTA, seyrek (N1)** — tek kişi, başka yazan yok: "Ödeme 5 Ocak" basılır, merkeze ULAŞIR ama yanıtı kaybolur ("kaydedilemedi" der); "Ödeme 5 Ocak, 14.00" basılır, düşer; bağlantı gelir, eşitleme olur; yeniden basılır → gönderilmez, "bu kaydın notu bu arada başka bir bilgisayarda ya da sekmede değişti" denir (not.mjs C2; üç basışlı C12 de). Cümle yanlış: değiştiren kendisi. Yazı kutuda durur, kayıp yok. Önceki kod: C2'de aynı, C12'de "Not değişmedi". Neden: hof-boot.js centralBefore, düşmüş sayılan basışın metnini merkezde olabilir saymıyor. Öneri: noteUnsent, tarayıcıdaki not zincirdeki kendi basışlarından birinin metniyse de true dönsün.
- **B5 ORTA (S1)** — ürün aralıkta fiyatsız AÇILIŞ stokuyla açılır (formdan ya da Excel'den 10 Adet, fiyat boş); 03.01'de 28.12 tarihli 1 × 30 giriş; devir → yeni yıl açılışı 11 Adet 0,00 TL, beklenen 330,00. Aynı ürün "fiyatsız giriş 10" ile açılsaydı 330,00. Fark arşivi de ayırdı: arşivin Stok ekranı 330,00 ↔ yeni yılın açılışı 0,00 (önceki kodda 0,00 ↔ 0,00). Mutabakat yeşil, uyarı yok (stok2.mjs, stok3.mjs "x"). Neden: cutPricesOf karta 30 yazıyor, ama stock-valuation.mjs valueOf açılış miktarı olan ürünü ortalamayla (10 × 0) değerliyor, kart fiyatına bakmıyor. Öneri: soruya göre.

## İddialar
- A1: kısa üreteçte çürütülemedi (yalnız bu kod: 26 tohum, 30.884 kart denetimi, 0 fark). A2: ÇÜRÜDÜ (B1, B2); 2.5.3 / 2.5.4 dosyasında açılış hiçbir fiyatı değiştirmedi, düz silmelerde kalan farklar üretecin eski sürüm modelinden. A3: ÇÜRÜDÜ (B2, B3); 30 tohum, 90 yenileme: 24 duruşun hepsinde yazılan yol sonuç verdi. A4: ÇÜRÜDÜ (B1); yedek, ikinci göç denenmedi.
- N1: KISMEN ÇÜRÜDÜ (B4). Başkasının notu hiçbir denemede ezilmedi; yanıt kaybı, beklerken başkasının yazması, notu silme, iki sekme, sayfa yenileme, başka kayda gidip dönme, yetkisiz kullanıcı doğru.
- S1: KISMEN ÇÜRÜDÜ (B5). Öbür sınıflar doğru: karışık tarih 600, KDV dahil fatura 400, silinen giriş / iptal fatura 250, satıştan iade 300, son giriş fiyatsız 375, ocak fiyatı 250, elle 0'lanmış 250, hiç fiyat yok 0, fiyatlı kart 1.000. 2.5.4 ile devredilmiş dosya açılışta değişmedi (1.880), Yenile'den sonra 5.040; Mutabakat hepsinde yeşil.
- T1 (okuyarak; mutasyon koşulmadı): devir-d4a6 girişleri tarih sırasıyla yazdığı için "son YAZILAN girişi al" kodunu geçirir; satıştan iadeyi sayan kodu, KDV'li tutarı alan kodu ve B5'i görmez. F5 yalnız merkeze hiç ulaşmayan isteği dener; yanıtı kaybolan isteği (B4) görmez. alis-fiyati-255 B1–B3'ü görmez.

## Karar çelişkisi
S-255-28 ile S-D4B1-1'in kaydı aynı ürün sınıfında ayrışıyor (docs/2.5.2-IS-LISTESI.md:310, AYNEN: "değer tabanı kart fiyatı olan ürünün (yıl içinde açılış / alış miktarı olmayan, faturasız girişli) 31.12 değeri 31.12'deki kart fiyatıyla hesaplanır"). S-255-28 metni açılış miktarı ayrımı yapmıyor → soru. Not için aykırı karar bulunmadı (anahtar sözcükle arandı, belgeler baştan sona okunmadı).

## KULLANICIYA SORULMALI
Halıyı aralıkta 10 Adet açılış stokuyla, fiyatını boş bırakarak açtınız. Ocakta, 28 Aralık tarihli 1 Adet × 30 TL girişi yazdınız. Yıl sonunda 11 Adet kaç TL ile devredilsin?
A) 330 TL: son fiyatlı girişin fiyatı bütün adede uygulanır; Stok ekranında bugün görünen değer budur (ÖNERİ). B) 0 TL: bugünkü gibi kalır, bilinen sınır yazılır; o zaman arşivin Stok ekranı 330, yeni yılın açılışı 0 gösterir. Not: A seçilirse aralıkta fiyatı yazılmış aynı ürün de (stok2 "z") aynı kurala girmeli.

## SONRAKİ SÜRÜME
- Aralıkta kartına 30 yazılmış, açılışı fiyatsız ürün 2.5.4'te de 0,00 ile devrediliyor ("z"; arşiv ekranı 330). · İki basış ağda yer değiştirirse merkezde ilk yazı kalır, ekran "kaydedildi" der (C10b; önceki kodda da). · 2.5.4 dosyasında, ürünü faturaya sonradan Düzenle ile eklenmiş alışta 31.12 kart fiyatı eski kalabilir (uretec v2.5.4 tohum 110, 205; son fiyat doğru).

## DOĞRULANMADI
C10b'nin gerçek ağda oluşması (sıra betikle zorlandı).

## DENENMEYEN
Fiyat: yedekten geri yükleme, göçün ikinci kez koşması, 2.5.1 → bu kod rastgele dizisinin modeli (kapsam daraldı). Not: 2.5.4'ün ekranı, mobil. Stok: alıştan iade, silinmiş ürün, dövizli fatura, ana şirket (hep ikinci şirket). Hız, tam npm test, paketlerin kendi testleri (ana oturumda).

## Kural notu
B1, B3, B4 (C2) önceki kodda da aynen var; iddiayı çürüttükleri için burada, sürüme alma kararı ana oturumda. B2 ve B5 bu farkla ortaya çıkan tutarsızlık.
