YÜKSEK / ORTA bulgu VAR (YÜKSEK 0, ORTA 5; dördü kullanıcının gördüğü yanlış / ters cümle ya da kaybolan tür, biri seyrek ağ koşulunda işaret kaybı)

İncelenen: t255-go-2 (05e92aa28), önceki kod 89abbb2ad (ayrı kopya). Betikler /root/destek-ortam/dk-go-3/betik/{form,form2,toplu,devir}.mjs; ham çıktı /root/destek-ortam/dk-go-3/*.log; resimler …/resim/.

## Bulgular
1. ORTA (Z2) — Düzelt'te kutu kaldırılınca yazılan avans tutarı yanlış. client/assets/hof-accounts.js:1298 (removedLine)
   (a) Diğer cari: 01.10 Gider Ödemesi 9.000 (karşılık 9.000), 01.11 Alacak Yaz 4.000 (açık). Ödeme Düzelt → kutu kaldırılır.
       YENİ: "Kaydedince 9.000,00 TL gider karşılığı silinir; bu tutar cariye verilen avans olarak kalır." + aynı pencerede "Bu ödeme carinin … açık borcundan başlayarak kapatır". ESKİ: satır boş.
       Kayıttan sonra (iki kodda aynı): avans 5.000, bakiye 5.000 (4.000 borcu kapattı).
   (b) Borç yok; 9.000 → 5.000 yazılır, kutu kaldırılır: cümle yine 9.000 avans der; kayıttan sonra avans 5.000. (form.mjs c, d)
   ÖNERİ: cümlenin ikinci yarısı tutar söylemesin: "… gider karşılığı silinir; açık borcunuzu aşan kısım cariye verilen avans olarak kalır."
2. ORTA (Z2) — Birbirine ters iki cümle birlikte ve kalıcı. hof-accounts.js:1625–1630 (syncFifo yalnız formun "change"inde; açık borç yanıtı gelince ve "input"ta çağrılmaz)
   Borç 3.000 (20.10). Yeni Ödeme: 12.000, kutu işaretlenir; tutar 2.000 yapılır (kutu gizlenir); tarih en son 16.10.
   YENİ: "Bu tarihte açık borcunuz yok: ödemenin tamamı gider karşılığı yazılır, sonraki tarihli borcunuz açık kalır." + "Bu ödeme carinin vadesi en önce gelen açık borcundan … başlayarak kapatır". Kaydet'e basılana dek durur (resim baktım).
   ESKİ: ikinci cümle yok. Kayıt: karşılık 2.000, borç 3.000 açık (birinci doğru). (form.mjs b)
   Aynı kök: hep işaretli caride 12.000 yazılırken Tab'a kadar ikisi birlikte (a); yanıt kutuyu gizleyince ikisi de yok (b2, 25.10).
   ÖNERİ: kapama notunun görünürlüğü gider parçasının sync'inin sonunda da tazelensin.
3. ORTA (Z4; turun kendi kararı "bütün Gider Türü seçimleri durur") — Toplu pencerede yanıtı düşen denemeden sonra tür ve kutu sessizce sıfırlanır. hof-accounts.js:1515 (`await load()`)
   'Aa Bir' (1.000) seçili, yanıt düşer (sunucu yazmıştır); 'Aa Üç' (3.000) işaretlenir, türü Yakıt yapılır; Karşılığını Yaz → "Önceki denemeniz kaydedilmişti; liste yenilendi…"; 'Aa Üç' artık işaretsiz ve Diğer Giderler.
   Yeniden işaretlenip basılınca veri tabanı 3.000 'other' (Yakıt değil → 770.90). ESKİ: tür durur ama pencere "Bu istek daha önce farklı içerikle kaydedildi." ile çıkmazdaydı. (toplu.mjs a; resim baktım)
   ÖNERİ: bu dalda da seçimler verilsin (kalanı değişmeyenin kutusu ve bütün türler durur), cümle ayrı kalsın.
4. ORTA (Z5) — Devredilmiş dosyada yazılamama nedeni her ödemeye aynı yolu söylüyor; Müşteri carisinde o yol kapalı. server/lib/expense-payment.mjs:138 ('devir' öbür nedenlerden önce)
   2026'da Müşteri'ye 500 ödeme, devir. Toplu pencere: "… karşılığını o yıla yazmak için … Devri Yenile'yi kullanın". Devri Yenile oturumunda aynı kalem: "Müşteri carisi" (yazılamaz; S-KS35-3).
   Çekle verilen 1.500 ve faturaya bağlı fazlalık 150 de oturumda yazılamaz (öbür nedenleri çıkar). 2.5.4 ile ve bu kodla devredilmiş dosyada aynı. ESKİ cümle yol söylemiyordu. (devir.mjs)
   ÖNERİ: Müşteri / çek / faturaya bağlı nedenleri 'devir'den önce sınansın ya da bu ödemelerde Devri Yenile denmesin.
5. ORTA, seyrek (Z1) — İşaret sessizce kaybolur, para sonucu değişir. hof-accounts.js:1375–1377 (covered: borç okunamadıktan sonraki bekleyişte bakiyeye dönülür)
   Borç 3.000 (20.10). Yeni Ödeme 2.000; ilk açık borç yanıtı düşer → kutu görünür, işaretlenir; tarih 16.10, ikinci yanıt yoldayken Kaydet.
   YENİ: kutu gizlenir, istekte expense yok → karşılık yok, bakiye −1.000. ESKİ: karşılık 2.000, bakiye −3.000. (form.mjs f)
   ÖNERİ: kullanıcının işaretlediği kutu yanıt beklenirken gizlenmesin (hep işaretlideki gibi).
6. DÜŞÜK (Z4) — "Önceki denemeniz kaydedilmişti" cümlesi, yenilenen listede yazılabilir ödeme kalmazsa hiç görünmez (tek ödemelik pencere): Kira denemesi yazılmış, tür Yakıt'a çevrilip basılınca yalnız
   "Bu ödemenin karşılığı girilmiş ya da ödeme kapanmış." yazar; kayıt Kira kalır. (toplu.mjs b)
7. DÜŞÜK (Z2) — Müşteri'ye dönmüş, karşılığı 0 olan işaretli ödeme: "tutarını değiştirirseniz gider karşılığı da değişir" yazar; 2.000 → 1.500'de karşılık 0 kalır. (form.mjs e, E2)
8. DÜŞÜK (Z2) — İşaretsiz 12.000 (16.10), borç 3.000 (20.10): ESKİ avans cümlesini yazıyordu, YENİ hiçbir şey yazmaz; kayıttan sonra avans 9.000. (form.mjs g)
