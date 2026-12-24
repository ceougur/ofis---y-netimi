YÜKSEK / ORTA bulgu VAR (1 YÜKSEK, 4 ORTA). Kod: t255-fatura (f3391ed58); eski: v2.5.4 (71977e9ca). Betikler /root/destek-ortam/dk-gunluk-2/betik, ham çıktılar aynı klasörde *.log.

## Bulgular
**B1 — YÜKSEK (K2) — aynı üründe son kalem bedelsizse alışın fiyatı karta hiç geçmiyor.** Kart 100; tek alışta 10 × 150 + 1 × 0 (mal fazlası, "10 al 1 bedava"); sonra 5 Adet satış.
- v2.5.4: Alış Fiyatı 150, stok değeri 3.900, satışın birim maliyeti 150. Bu kod: 100 / 2.600 / 100. Bedelsiz kalem önce yazılırsa iki sürümde de 150. Yıl sonu açılışı aynı (3.545,45).
- Yer: server/routes/invoices.mjs lastLineOf (3719, 3741): ürünün yalnız SON kalemi yazar, fiyatı 0 ise hiçbiri. Kural 2.5.5'in önceki turunda girmiş (2714df1aa'da da var); FARK 1 koruyor. Kanıt: bedelsiz.mjs → ikisi.log; üreteç eski-21, eski-22.
- Öneri: lastLineOf ürünün fiyatı 0'dan büyük SON kalemi olsun; Düzenle'nin karşılaştırdığı `recorded` fiyatı da (3689) aynı kalemden alınsın.

**B2 — ORTA (K5; gerileme) — "Aynı Kayıt İki Yerde Değişti" durağının yazdığı yol sonuç vermiyor.** Oturumda Halı 100 → 90 (elle), yeni yılda 140 (elle) ya da 160 (ocak alışı); Bitir durur, ürünün adını yazar (doğru). Cümle "oturumda yaptığınız değişikliği geri alın … Bitir'e yeniden basın" der; fiyat 100'e geri alınıp Bitir'e basılır:
- v2.5.4: biter (kart 140 / 160). Bu kod: aynı cümleyle yine durur. Kalan tek yol Vazgeç: oturumun bütün düzeltmeleri gider.
- Yer: server/lib/devir/renew.mjs:296 (mergeCardPrices): oturumda elle satır OLMASINA bakıyor, sonuçta fiyat değişmiş mi bakmıyor. Kanıt: durak.mjs → durak.log.
- Öneri: koşula "oturumdaki kart fiyatı devir kopyasındakinden farklı" eklensin; farklı değilse oturumun elle satırları birleşime girmesin (girerse kart 100'e döner).

**B3 — ORTA (K3; gerileme) — 2.5.4'te aynı ürünün iki kalemle alındığı dosyada, silinip geri yüklenen girişin fiyatı dönmüyor.** 2.5.4'te tek alış 2 × 450 + 1 × 900; bu kodda giriş 5 × 335 → sil → Silinenler'den geri yükle.
- Beklenen (ve v2.5.4) 335, değer 9.380; bu kod 900, değer 25.200. Gerçek saatle 5 üründen 2'sinde (iki kalemin aynı milisaniyeye düştüğü alışlar).
- Yer: server/routes/stock.mjs:871 returnPrice, dropPrice'ın tersine settlePrices çağırmıyor; eski satırın sonu 450, kart 900 olduğundan replayPrices karta dokunmuyor. Kanıt: ikikalem.mjs → ikisi.log; üreteç goc-42 #20.
- Öneri: silme ve geri yüklemede, sahipsiz (source_id NULL) satır kalmışsa önce ürünün eski satırları sahiplendirilsin.

**B4 — ORTA (K9) — kesikken gönderilemeyen nottan sonra, dokunulmamış kutu başkasının notunu eziyor.** Ayşe kesikken not yazar (gitmez); bağlantı gelir; Veli "Veli 2" yazar; Ayşe başka kayda geçip döner (kutuda "Veli 2"); Veli "Veli 3: ödeme 5 Ocak'ta" yazar; Ayşe kutuya DOKUNMADAN Notu Kaydet'e basar.
- Merkezde "Veli 2" kalır, Veli'nin son notu gider. Aynı sayfada kesiklik olmasaydı "Not değişmedi" denirdi. İki sekmede de: B sekmesinin kaydettiği notu, A'nın dokunmadan basması eziyor.
- Yer: client/assets/hof-boot.js:152 unsentNotes yalnız kayıt numarasını tutuyor. Kanıt: ekran.mjs → ekran.log K9-1, K9-5.
- Öneri: gidemeyen YAZI ve o andaki merkez notu saklansın; yalnız kutu hâlâ o yazıyı taşıyorsa ve merkezdeki not o günden beri değişmediyse yeniden gönderilsin.

**B5 — ORTA, seyrek (K8) — tamamı ciro edilen evrakla ödenen alış taslağının Vade'si yanlış.** 1.000 TL alış, portföydeki 1.000 TL çek ciro edilecek: taslak kartında Vade 23.01.2027, kaydedilince 24.12.2026 (belge günü). Peşinde ikisi de belge günü.
- Yer: client/assets/hof-invoices.js:2780 draftPaid yalnız cash + cheques toplar, endorse'u saymaz. v2.5.4 taslak kartında Vade satırı hiç yoktu (kod okundu); satır 2.5.5'te geldi, bu tur ciroyu dışarıda bırakmış. Kanıt: ekran8.log ve ekran görüntüsü.
- Öneri: ciro evraklarının tutarı da toplansın (sunucu ayrıntıda tutarı versin).

## İddialar
- K1 DOĞRU: 270 rastgele dizi (3'er ürün), 258'i sonuna kadar koştu, 12'si üretecin 0 TL'lik faturası reddedilince yarıda kaldı; fiyat, değer, miktar, satış maliyeti, her gün sonu ve mizan farkı 0. Elle: sil / dön / yeniden sil, ürün çıkar / ekle / çıkar, iki kalemden biri çıkar, faturayla açılan ürün.
- K2 YANLIŞ (B1). 215 dizide (21 ve 22 bedelsiz son kalem ayıklanarak yeniden koşuldu: eskiB-*.log) kalan 3 fark, 2.5.4'ün aynı milisaniyede kaybettiği fiyat satırından gelen gün sonu fiyatı; yeni kod doğru.
- K3 YANLIŞ (B3). 270 dizide (11'i üretecin 0 TL'lik faturası yüzünden yarıda) açılış hiçbir fiyatı değiştirmedi; kalan farklar B3, SONRAKİ SÜRÜME'deki gün sonu ve 2.5.4'ün kendisinin belgeden çıkardığı ürün (eski davranış).
- K4 DOĞRU: 2.081,10 ve 2.000,00; iptal Aralık'ta, devirden önce Ocak'ta, oturumda × bu kod / 2.5.4 dosyası (6 hücre).
- K5 KISMEN YANLIŞ (B2). İptal / Düzenle / yeni alış / ikinci yenileme / ocak iptali: 7 koşu, 106 ürün (3'ü 2.5.4 ile devredilmiş dosya), tek dosyalı ikizle kart ve açılış farkı 0. Vazgeç'in izsizliği ayrıca ölçülmedi.
- K6 DOĞRU (bakılan kadarı): miktar, mizan, Mutabakat Testi, yedekten geri yükleme, 002, açık ürün kartı 409.
- K7 DOĞRU: EDM 1,2 sn bekletilip çek kartı gerçekten kaydedildi → Düzenle 409, çekin vadesi durdu; ardışık üç Düzenle 200.
- K8 KISMEN YANLIŞ (B5); stok PDF'i ve fatura Excel'i 0,0125 yazıyor, toplam 12,50.
- K9 KISMEN YANLIŞ (B4); not silme, iki kayıt arası geçiş, ikinci basışta kayıt doğmaması doğru. Sayfa yenilenince gidemeyen yazı kaybolur, kutu merkezdekini gösterir.
- K10 DOĞRU: çok sekme, aynı sekmede iki satır, silinmiş kayıt, olmayan numara, boş Dosya No; klavyeyle açılan iki kart doğru. İki çalışma sayfası koşulmadı (paketin F4 senaryosunda var).
- K11: testler B1 (bedelsiz son kalem yok), B2 (durağın yolu denenmiyor), B3 (programda iki kalemli eski dosya + geri yükleme yok), B4 (hep aynı kayıtta kalınıyor), B5 (taslak denemelerinde endorse boş) hatalarını taşıyan kodu geçirir.

## Karar çelişkisi
GECMIS-KARARLAR, 2.x iş listeleri, banka planı ve C7B sözcük aramasıyla tarandı (bedelsiz, iki kalem, Alış Fiyatı, iki yerde değişti, Notu Kaydet): aykırı karar bulunmadı. B2, DEVİR NEDEN DURDU kararına ("nedenini kullanıcıya açıkça türkçe yazsın program") uymuyor: yazılan yol işe yaramıyor.

## KULLANICIYA SORULMALI
Yok (B1'de 2.5.4'ün davranışı korunur).

## SONRAKİ SÜRÜME
- 2.5.4 dosyasında, araya yanlış giriş girmişken doğru alış birden çok kez Düzenle'nmişse, yanlış silinince ARADAKİ günün fiyatı eski kalıyor; son fiyat doğru (goc-42 #35).
- Not gidemese de yeşil "Merkezi sunucuya kaydedildi" bildirimi çıkıyor (eskiden de; yanında kırmızı uyarı da var).

## DOĞRULANMADI
Yok.

## DENENMEYEN
Şirket Verisini Sıfırla; kilitli dönem ve kilit izi; dövizde yalnız USD; faturayla alıştan iade (stok çıkışı olarak denendi); Kredi Kartına İade cümlesi ile Stok formunun yardım yazısı (yalnız kod okundu); 200 belgelik toplu silme hızı; Windows; paketin kendi testleri (ana oturumda).
