# s10 DÜŞÜK bulgularının dağıtımı (23.12.2026; yalnız okundu, KOŞU YOK; kod: ana-yk/rest-dene, ace3aad17)

Kaynak kısaltması: p1 = para1, p2 = para2, e1 = ekran1, e2 = ekran2. HA = client/assets/hof-accounts.js, INV = server/routes/invoices.mjs, HI = client/assets/hof-invoices.js, RC = server/routes/report-center.mjs.
Satırlar koddan okundu; "oluyor mu" sütunu ekranda yeniden üretilmedi. AL'lerin hiçbiri tutar, bakiye ya da defter satırı değiştirmez.

## gunluk
- Mahsup edilmiş fatura mahsubun altına düşürülünce ileti (p1-D1) · INV:1265'in yanı, `editInvoice` (genel ileti server/lib/integrity.mjs:111; denetim :827 `over`) · **AL** · yazmadan önce faturanın `invoice_offsets` toplamı (iki yön; INV:3937'deki koşul) yeni tutarı (TL) aşıyorsa 409: "Bu faturanın 338,80 TL'si mahsup edilmiş; tutarı 300,00 TL'ye düşürülemez. Önce fatura kartındaki Bu Faturayı Kapatanlar'da mahsubu Kaldır ile kaldırın, sonra faturayı düzeltin." Ret aynı, yalnız cümle. Mahsuplu faturanın carisi değişince de aynı genel ileti çıkar (koddan; aynı denetime girsin)
- Kuruş altı birim fiyat iki hane görünüyor (p1-D4, e1, e2 stok listesi) · HI:2763 (gelen belge ön izlemesi HI:4053), client/assets/hof-stock.js:182, :206, :215 · **AL** · yalnız Birim Fiyat hücresi var olan `priceText` ile yazılır (en az 2, en çok 4 hane): "₺0,0745"; tutar ve toplamlar AYNEN. Kart PDF'i ve stok Excel'i (stock.mjs:302, :647) aynı biçimleyiciyi alırsa ekran = çıktı olur
- Taslak kartında "Peşin ödeme yok.", vade yok (p1-D5, e1) · HI:2840, Vade satırı HI:2821 (`doc.status === "issued"` koşulu) · **AL** · taslakta `doc.payment` (INV:1406 taslağı AYNEN döndürür) doluysa cümle yerine: "Taslakta girilen ödeme: Nakit 500,00 TL · 1 senet 700,00 TL (vade 10.01.2027). Kaydedilince işlenir."; Vade satırı taslakta `doc.payment.dueDate`'ten. Boş taslakta bugünkü cümle
- "2 iade" iptal edileni de sayıyor (e1) · HI:2805 · **AL** · sayı `status !== "cancelled"` olanlardan; alttaki İadeler listesi "iptal edildi" yazısıyla AYNEN
- Çek vadesi boşken önce onay, sonra hata (e1) · HI:2542 `badCheque` denetiminin yanı (onay :2577, :2589; evrak satırı :1405) · **AL** · aynı kalıpta: "1. evrakın (çek) vadesi yazılmadı. Vade Tarihi'ni girin ya da satırı × ile silin." (taslakta aranmaz). Çek / Senet formunda bu sıra yok: vade orada zorunlu alan (hof-cheques.js:268)
- Mahsupta karşı belge yerine kendi numarası (p1-D2) · server/lib/obligation-input.mjs:44 `offsetLabel` → invoice-settle.mjs:476 · ALMA · doğru (etiket yalnız karşı tarafa göre kuruluyor), ama düzeltme para çekirdeğinin dosyalarında; sayı ve bağ doğru, seyrek
- Çekin vadesi / bankası düzeltilince eski yazı (p1-D3) · cheques.mjs:304 civarı · ZATEN VAR · `gunluk` G6
- Çek düzenlenince makbuz no değişiyor (e1) · cheques.mjs:328 (`receiptSeq`), düzeltme :642–647, geri yükleme :1100 · ALMA · yalnız taksite sayılan çekte ve tutar / cari / tarih / kart değişince; satır silinip yeniden yazılıyor, numara tekrar kullanılmıyor; para etkisi yok
- Dokunmadan "Düzelt" ters kayıt + yeni fiş yazıyor (p2-D1) · hof-bank.js:1944 fiş formu · ALMA · kararlı: BANKA-MODULU-PLAN §3.8 (Düzelt = ters + yeni fiş); form bunu en üstte söylüyor; test/e2e/senaryo-dokunmadan-para.mjs:8 "bilerek"; G8'in KAPSAM DIŞI maddesiyle aynı
- Pasif hesap / kartla yazılmış fişin Düzelt'inde başka hesap seçili (e2) · hof-bank.js:1960, :1977 (yalnız etkin hesaplar listeleniyor) · ALMA · seyrek; sunucu nedeniyle reddediyor, veri değişmiyor (2.5.4 satırların kendisini düzeltti, fiş formu kaldı)
- Çok bankada ilk hesap seçili (e1) · hof-bank.js:2959 `preselect` / `defaultId`, :2966 · ALMA · kararlı: Banka Ayarları › Varsayılan Tahsilat Hesabı; kartta ön seçim yok (plan §3.5/3)
- Düzenlemede "61,2" (e1) · HI:129 `amountText` · ALMA · kararlı: 2.4.4 UI9 notu (HI:130–132) "Miktar ve öbür tutar kutuları değişmez"
- Aynı adlı cari seçilince cari no yok (e1) · HA:695 (öneride "· No …" yazıyor), seçilen kutu HA:662 · ALMA · seçim anında ayırt ediliyor; ortak seçicinin bütün formlarını değiştirir
- Stok kartında Toplam Çıkış / Giriş ₺ (p2-D7) · stock.mjs:108 · ALMA · toplam, altındaki satırların Tutar'ına eşit; değiştirmek sayı kuralıdır
- Kritik süzgeci −2 stoklu ürünü göstermiyor (e2) · server/lib/accounts.mjs:255, stock.mjs:140 · ALMA · kararlı: 2.4.3 B9 (Kritik / Tükenen / Eksi ayrışık); ürün Eksi Stoktakiler'de. Ayrışmayan taraf Kategoriye Göre raporu (RC:3051 `item.low`), seyrek
- Alış fiyatı düzeltilince eski satışın maliyeti (p2-D8) · ALMA · raporda yazılı davranış; kaydedilmiş satışın maliyeti değişmez (`gunluk` G4 de bunu korur)

## go-ekran
- "₺1.720 çek 7 gün içinde", 14–18 gün gecikmiş çekte de (e1, e2) · hof-overview.js:163; sayı overview.mjs:192 (gecikmiş + bugün + 7 gün) · **AL** · yazı: "₺1.720 çek vadesi geçmiş ya da 7 gün içinde"; sayı AYNEN
- Nakit Akış'ta kaynak "pos" (e2) · hof-overview.js:302 `ROW_LABELS` (PDF / Excel'de ad var: overview.mjs:43) · **AL** · KURAL yazım düzeni; aynı adlar eklenir: POS, Blokeli POS, Komisyon Tahsili, Tahsildeki Çek ve Senet
- "· Kayda git" tıklanmıyor (e1) · HA:582, aynısı hof-plans.js:518 (ilk dalgada sahibi yok; `para-3` sonra girer) · **AL** · KURAL yazım düzeni; yazı aynı bağlantının içine alınır: "Kayda Git" (`data-act="reveal"`). Kart satırını da go-ekran yazsın, `para-3` üstüne gelir
- Devredilmiş caride "Bu carinin faturası yok" (p2-D5) · HA:644 · **AL** · carinin hareketlerinde devir faturası satırı varsa (kimliği `devir-<yıl>-kalem-inv:` ile başlar; `account.ledger`) cümle: "Bu yıl faturası yok. Geçen yıldan devreden faturası Hareketler'deki devir satırında." Ocak 2027'de her devirli müşteride görülür. `devirKalemleri` yanıtı KULLANILAMAZ: sunucu onu yalnız `pay=open` + `side` isteğinde verir (INV:4139)
- "Otomatik" seçeneğinin iki adı (e1) · hof-cheques.js:337 · ZATEN VAR · `go-ekran` §3.7 ("Otomatik (Vadesi En Önce Gelen)")
- Ödeme Sözü rozeti en geç sözü gösteriyor (e1) · accounts.mjs:99 · ALMA · kararlı: S72 / S73 = A (söz bütün borcu kapsar, en geç gün)

## kucuk-e
- "kurumsal kartlar" (p2-D11) · client/admin.html:165 · **AL** · KURAL "'Kurumsal' yok"; "Banka hesapları ve kredi kartları için denetim …"
- Yeni kullanıcıda "−2" (e2) · client/assets/admin.js:275 `grantsFrom`; gizli iki yetki server/lib/permissions.mjs:124 (`bank.statement`, `bank.reconcile`) · **AL** · `remove`'a yalnız ekranda kutusu olan yetki girer (tek koşul). Bugün etkisi yok, ama iki özellik açılınca bugün açılan kullanıcılar onları göremez; permissions.mjs:118'deki "değerleri korunur" kuralına da aykırı. Eski kullanıcıdaki kayıt, yetkisi yeniden kaydedilince düzelir
- Elle "Ödeme Hatırlatma" alacaklıya "ödemeniz için teşekkür ederiz" (e2) · hof-whatsapp.js:26, `render` :33 · **AL** · W1'in kalıbıyla: kapanış yalnız borçlu caride yazılır; alacaklıda "Sayın {Ad}, {Firma} hesabınızda güncel alacağınız 1.250,00 TL. Bilginize sunarız." S93'e (tedarikçiye otomatik hatırlatma gitmez) dokunmaz; elle gönderim serbest kalır
- Görevde iç kod ve Kayda Git (e1-E1-6) · hof-workspace.js:858 · ZATEN VAR · `kucuk-e` E13 (D BM-255-GUNLUK)
- Birleşik Rapor'da Cari Alacak çekleri içeriyor (p2-D6) · companies.mjs:257, :270 · ALMA · sayı ANLIK DURUM'un tanımı (overview.mjs:6: cari + portföydeki çek); yalnız başlık eksik. En çok iki şirketli ofiste görülür; sonraki sürüme öneri: başlık "Toplam Alacak" / "Toplam Borç"

## tablo-m (RC'de ilk giren paket)
- Üç raporda TOPLAM yok (e2) · RC:2848 (Çek / Senet Portföyü, iki yön), RC:2890 (Çek / Senet Hareketleri), RC:2981 (Stok Hareketleri) — `footerUniform` karışık satırda toplamı gizliyor · **AL** · KURAL "her raporda alt TOPLAM satırı"; var olan `footerGroups` (RC:175, örnek RC:2632): Portföy "TOPLAM Alınan" / "TOPLAM Verilen"; Çek ve Stok Hareketleri'nde işlem adı başına bir TOPLAM. Yönler birbirine EKLENMEZ, Net satırı yok (2.4.3 UX24 düzeni); ekran = PDF = Excel kendiliğinden

## para-1
- Devri Yenile "Düzeltme Yeni Yıla Dokunuyor" yalnız "1 kayıt" diyor (e2) · server/lib/devir/iletiler.mjs:965; veri renew.mjs:94 `splitLate` · **AL** · KURAL DEVİR NEDEN DURDU; `splitLate` tanınan kayıtların türünü, carisini, gününü, tutarını da verir (en çok 5, sonra "ve N kayıt daha"; 3.11'deki `tasinan-kalem` kalıbı): "…31.12.2026 tarihinden sonra tarihli 1 kayıt değişti: “ABC Ltd” carisinin 05.01.2027 tarihli 500,00 TL tahsilatı". P35 yalnız kart adını istiyor, bu genişletir. Listedeki en büyük AL (~10 satır)
- İkinci devirden sonra fatura numarası cari kartında yok (p2-D3) · ZATEN VAR · `para-2` ("Ad ve tutar", devir/plan.mjs `itemText`); cari kartı ve ekstre satırı kabul hücresine eklensin
- Devirden sonra karşılıksız çek yaşı işlem gününden (p2-D4) · ALMA · kararlı: S11 = A (kilitli dönemdeki kapanış değişmez, karşılıksız tutar AYRI borçtur); `para-1` P30 aynı kural
- Şüphelili devirli caride Borç / Alacak Toplamı büyük (p2-D10, e2) · devir/plan.mjs:346–358 · ALMA · bakiye doğru; 2.5.1 BM-1 "karar verilmedi, net etkilenmiyor" diye açık bırakmış → aşağıda KULLANICIYA SORULMALI
- "Önce Aralık Mahsubunu Yapın" mahsup edilecek KDV yokken (e2) · preflight.mjs:502–505 · ALMA · durdurmaz; 2.5.2 satır 606 "karar metnine uygun". Düğmenin pasifliği 2.5.3 KB2-5 = A ("hareket olmasa da Aralık mahsubu yapılabilmeli") ile ÇELİŞİYOR olabilir: ana oturum bir kez denesin
- Taksit tablosunun Ödenen'i kart toplamından farklı (p1-D7) · ALMA · kart taksitlere tam bölünmemişken; ekran farkı ayrıca yazıyor

## fatura-1 (sonraki dalga)
- Yeniden kaydedilince gün içi sıra (p1-D6) · ZATEN VAR · S-255-12 = A, `fatura-1`in ilk adımı (düzenleme ilk kayıt anını korur)
- Kilitli dönemde İptal Et açık (p2-D12) · INV:1552 `canCancel` · ALMA · basınca açık ileti, veri değişmez; iptalin kilit / yıl kuralını `fatura-1` yeniden yazıyor, düğme o işle birlikte değerlendirilsin
- Parça parça iadede KDV 1 kuruş (p1-D8) · ALMA · yalnız yuvarlama, genel toplam birebir → KULLANICIYA SORULMALI

## Sahibi yok
- Vazgeç dolu formu sormadan kapatıyor, son kutudan Tab + Enter Vazgeç'e basıyor (e1) · hof-core.js:1711, :1715 · ALMA · Vazgeç açık bir iptaldir, soru Esc / dışarı tıklama içindir (:1321); bütün formların davranışını değiştirir
- Kasa eksi iletisinde "başka bir kasadan" (e1) · hof-core.js:529 · ALMA · yalnız öneri cümlesi; sonraki sürüme: "Ödeme bankadan ya da kartla yapıldıysa yolu değiştirin."
- Kayıt önerisinde aynı adlı iki kayıt (e1) · hof-plans.js:254 · ALMA · seyrek; sonraki sürüme: `phoneOf` ile telefon eklenir (tek satır)
- "Tahsilat · Bu Ay" açılışı sayıyor (e2) · cash.mjs:163–164, hof-workspace.js:758 · ALMA · kararlı: 03.10.2026 "Kasa raporları değişmez"; koddaki not kullanıcının kendi açılışını bilerek dahil ediyor
- İzin 7,5 gün (e2) · staff.mjs:122 · ALMA · alan "tam gün" tanımlı, sütun INTEGER; yarım gün yeni özellik
- "Diğer Vergi"de 360 toplamı (p2-D9) · tax.mjs:71 · ALMA · bilinçli: "Diğer Vergi toplam 360 ile karşılaştırılır"; 2.5.0 iş listesi:87'de de yazılı
- Geri yüklenen POS'ta BSMV ayrımı (p2-D2) · bank/pos.mjs:864 `restoreSale` · ALMA · çok seyrek (bankaya geçmiş satış silinip geri yüklenince), toplam doğru; kök neden okunmadı
- Nakit Akış'ta pasif kartın borcu yok (e2, "pos" maddesinin ikinci yarısı) · server/lib/bank/vouchers.mjs:844 `cardDueFlows` · ALMA · kararlı: plan §8.9, yalnız ETKİN kartın borcu son ödeme gününde yazılır (koddaki not :840)

## Sayılar
Kaynakta 48 madde (p1 8, p2 12, e1 15, e2 13). Birleştirilip ("pos" ve "aynı adlı" maddeleri ikiye ayrılıp) 45 satır oldu: **AL 14** (5'i KURAL: "pos", Kayda Git, kurumsal, TOPLAM, devir nedeni) · **ALMA 26** · **ZATEN VAR 5**.
AL sınırı (14) için ALMA'ya çekilenler; gerekirse yedek: mahsupta kendi numarası, Birleşik Rapor başlığı, "başka bir kasadan", kayıt önerisinde telefon.

## KULLANICIYA SORULMALI (ikisi de acele değil; ana oturum "uç durum böyle kalsın"ı önerebilir)
- Devirden sonra şüpheli alacağı olan carinin Borç ve Alacak Toplamı şüpheli tutar kadar büyük görünüyor (bakiye doğru); toplamlar devirsizdeki gibi mi olsun?
- KDV dahil fatura parça parça iade edilince iadelerin KDV'si faturadan 1 kuruş ayrılıyor (57,48 / 57,49; genel toplam aynı); son iade farkı kapatsın mı?

## YERİ BULUNAMADI
Yeri hiç bulunamayan yok. Yeri bulunup kök nedeni okunmayanlar: p2-D2 (BSMV ayrımı), p1-D8 (iade yuvarlaması), p1-D7 (taksit tablosu), Aralık mahsubu düğmesinin pasifliği.
