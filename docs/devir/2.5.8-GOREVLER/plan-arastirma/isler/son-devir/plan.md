# son-devir — V1–V5 (31.12.2026)
Kod: v2.5.7 (`git diff v2.5.7 HEAD -- client server` boş). Betikler, çıktılar ve yamalar bu klasörde; yamalar yalnız kendi kopyamda denendi. Komşu testler `komsu.txt`. Ekran görüntüsü alınmadı; sayılar API'den.

Özet: V1 SORULUR (yanlış fatura, iptalde yanlış borç ve stok) · V2/T1-9 ÜRETİLEMEDİ · V2/T2-81 SORULUR (uç) · V2/T1-58 KARARA UYGUN, T2-19 SORULUR (çıkmaz) · V3 SORULUR · V4 SORULUR (tam plan) · V5 SORULUR.

### V1) Devri Yenile oturumunda aynı fatura iki satır; ikinci satırdan iade (T1-10, T2-33, T3-5)
1. KOŞU: `v1.mjs`, `v1b.mjs`, `v1c.mjs`, `v1d.mjs` (.txt). İade araması aynı faturayı iki satır verir; ikincisi "2026 (Devredilmiş Yıl)" grubunda. Fatura listesi tek satır. İkinci satırdan yapılan İLK iade faturaya BAĞLANMAZ:
   - Faturalar 500 (vade 10.01) ve 1.000 (vade 20.03). 1.000'likten 300 iade: kalanlar 200 / 1.000, gecikmiş 200. İlk satırdan: 500 / 700, gecikmiş 500. Borç ikisinde 1.200.
   - Taksitli 900: kart "ödenen 300, toplam 900"; ilk satırdan toplam 600. Kalan ikisinde 600.
   - 10 masa satıldı (1.000), 3'ü ikinci satırdan iade, sonra asıl fatura iptal: program İZİN VERİR (200). Borç −300, stok 23 (açılış 20 adetti). İlk satırdan iade varsa iptal 409.
   - Oturumda 1.000 → 500 düzeltilen fatura ikinci satırda hâlâ 100 adet: 800'lük iade kabul, borç −300. Oturumda iptal edilen fatura da ikinci satırda duruyor: 800'lük iade kabul, borç −800.
   - Hepsi Bitir'den geçip yeni yıla böyle yazılır; `v1b` dizisinde Mutabakat Testi yeşil. Düzeltilmemiş faturada aynı mal iki satırdan iki kez iade EDİLEMEZ (400, "en çok 7 Adet").
2. DOĞRUSU: ilk satırın sonucu (ikiz koşu, `v1b.txt` yasayan): 500 / 700, gecikmiş 500, stok 13, iptal 409.
3. SIKLIK: Devri Yenile'de Aralık iadesi girip ikinci satırı seçen her ofiste, Ocak 2027'den başlayarak. Yanlış faturanın vadesi görünür; iptalde borç ve stok da yanlış.
4. ÇARE (koşuldu, `v1d.mjs`): yanlış iadeyi iptal edip İLK satırdan yeniden girmek; aynı oturumda da ikinci bir Devri Yenile'de de düzelir (500 / 700).
5. NEDEN: `server/routes/invoices.mjs:687` archiveEntries, oturumda düzeltilen yılın kendi arşivini de sayar; :4290 onu ikinci satır yapar; returnOriginalOf `arsiv:` kimliğini arşivden okur, `original_id` boş yazılır. ÇÖZÜM (`deneme-V1.patch`, tek dosya): arşiv listesi yalnız devir tabanından önce kapanmış yılları sayar (aynı dosyadaki laterArchives ölçüsü) ve `arsiv:` kimliğinin faturası dosyada açıksa o fatura kullanılır. Kopyada: tek satır, `v1b` sayıları ilk satırdakiyle aynı; iptal edilmiş faturaya iade 400. Komşu 5 test dosyası 28/28 yeşil. Bozduğu görülmedi.
   TEST: `iade-oturum-tek-satir-258.test.mjs` (iki açık fatura + taksitli + düzeltilmiş + iptal edilmiş). Yalnız satırı gizleyen kod, `arsiv:` kimliğiyle doğrudan iade denenince kırmızı olur.
6. KARAR: iki satırı isteyen karar bulunamadı (GECMIS-KARARLAR, 2.5.2–2.5.7 iş listeleri arandı). S-DKD2-3 = A (docs/2.5.2-IS-LISTESI.md:343) yeni yıldaki iade içindir, değişmez.
7. SONUÇ: SORULUR.

SORU: Ocak'ta Devri Yenile'yi açtınız, Aralık'ta geri gelen 300 TL'lik malı gireceksiniz. Arama aynı faturayı iki kez gösteriyor. İkincisini seçerseniz iade o faturadan değil, müşterinin en eski borcundan düşüyor: gecikmiş borcu 500 yerine 200 görünüyor.
A (öneri): fatura tek satır görünsün, iade hep o faturaya yazılsın. Yeni soru çıkmaz; denemede başka sayı değişmedi. B: iki satır kalsın, ikincisi seçilince program uyarsın. C: Uç durum, böyle kalsın.

### V2-a) Kalemi sürüm farkıyla kalkmış fatura (T1-9)
1. KOŞU: `v2a.mjs`: 2.5.5 (4 tohum, 220 cari), 2.5.6 (4 tohum, 240) ve 2.5.7'nin (2 tohum, 120) gerçek koduyla devredilmiş rastgele dosyalar 2.5.7'de açıldı, düzeltmesiz Devri Yenile: 727 kalemde kalkan 0, yeni 0, tutarı değişen 0; sayısı değişen cari 0. Bu sınıf oluşmadı. `v2c.mjs`, üç sürüm: Ocak tahsilatı bağlı fatura oturumda iptal edilince ya da başka cariye taşınınca Bitir DURUYOR; cariyi, belgeyi, tahsilatı ve tutarı yazıyor.
2. DOĞRUSU: durması (S-YEN-1 = A). 3. SIKLIK: 2.5.5 ve sonrasında görülmedi. 4. ÇARE: gerekmez.
5. NEDEN: `server/lib/devir/renew.mjs` renewConflicts: kalem bugünkü planda da yoksa "kullanıcının düzeltmesi değil" sayılır. Kaynaktaki örnek 2.5.3 devridir (dk-d1b2-rapor.md B2). Çözüm denenmedi, gerekmez.
6. KARAR: S-YEN-1 = A (docs/2.5.2-IS-LISTESI.md:292): "A (ÖNERİ): Yenile DURUR, çakışma listesinde gösterilir".
7. SONUÇ: ÜRETİLEMEDİ. Taranan dizilerin dışındaki bir düzende oluşabileceği dışlanamaz.

### V2-b) İkinci Devri Yenile'de "kart eksik" uyarısı çıkmıyor (T2-81)
1. KOŞU: `v2b.mjs`: 600'lük taksitli fatura, 03.01 iade 200, 05.01 devir, 08.01 iade iptal, 09.01'de bir taksitin vadesi değişti. Borç 600, kart 400 (devredilmemiş ikiz 600 / 600). 1. Yenile: "taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı" + yapılacak iş. 2. ve 3. Yenile: uyarı YOK, kart yine 400.
2. DOĞRUSU: kart eksik kaldıkça uyarının yinelenmesi. 3. SIKLIK: seyrek (dört adım üst üste). Borç doğru.
4. ÇARE (koşuldu): "Eksik Kısım" adıyla 200'lük kart (carinin mevcut borcu): kartlar 400 + 200 = borç 600.
5. NEDEN: uyarı yalnız o Yenile'de iptali kopyaya uygulanan iadenin kartlarına bakar (`server/routes/devir.mjs:1503` eskiKartlar → `renew.mjs:399, 655`); ikincisinde iade zaten iptallidir (koddan okundu). Çözüm: arşivdeki kart ↔ yeni yıl kartı farkını her Yenile'de okumak; DENENMEDİ.
6. KARAR: BM-255-PARA1-DUZELTME (3), baş mimar kararı (docs/devir/2.5.5-IS-LISTESI.md:202): "kart yeni yılda elle değiştiyse yeni yıldaki hâli kalır". Uyarının yinelenmesi için kullanıcı kararı bulunamadı. 7. SONUÇ: SORULUR (uç).

SORU: Müşterinin borcu 600, taksit kartı 400. Program bunu ilk Devri Yenile'de söyledi, ikincisinde söylemiyor. A: her Devri Yenile'de yeniden söylesin (bedeli: bilerek böyle bırakan her seferinde okur). B: yalnız Devir Raporu'nda yazsın. C (öneri): Uç durum, böyle kalsın; bir kez söylendi, çaresi çalışıyor.

### V2-c) İletiler (T1-58, T2-19)
1. KOŞU: T1-58 (`v2b.txt`) metin AÇIK: cari, belge no, 08.01.2027 iade faturası, "önceki tutar 500,00 TL" ve üç adım yazıyor. T2-19 (`v2d.txt`): iade 03.01'de girilip devirden sonra SİLİNMİŞ; oturumda asıl fatura iptali 409 "Bu faturanın 1 iade faturası var; önce iade faturalarını iptal edin." İletinin dediği yapıldı: iade oturumda iptal edildi (200), fatura iptal edildi (200), sonra Bitir DURDU ("31.12.2026 tarihinden sonra tarihli 1 kayıt eklendi, değiştirildi ya da silindi"). Yani ÇIKMAZ. Oturumda borç da 400 görünüyor (yeni yılda 500). İade silinmeyip İPTAL edilmişse sorun yok; devirden ÖNCE silindiyse de yok (`v2c.txt` SIL).
2. DOĞRUSU: silinen iade, iptal edilen gibi: fatura iptal, Bitir biter, borç 0. 3. SIKLIK: seyrek; ama fatura Devri Yenile'de iptal edilemiyor. 4. ÇARE: iletinin gösterdiği yol çalışmıyor; başka çare denenmedi.
5. NEDEN: `server/routes/devir.mjs:1482` yalnız yeni yılda iptal durumunda duran iadeyi kopyaya taşır, silineni görmez. ÇÖZÜM (`deneme-T2-19.patch`, aynı sorguda iki değişiklik): yeni yılda bulunmayan iade de iptal edilir. Kopyada (`v2d-yeni.txt`): iptal 200, Bitir done, borç 0; `devir-goz-255` 15/15. Arka arkaya iki Devri Yenile ve Silinenler'den geri yüklenen iade DENENMEDİ.
6. KARAR: T1-58 → S-YEN-1 = A (yukarıda). T2-19: BM-255-PARA1-DUZELTME (2) (baş mimar kararı, aynı satır) yalnız "Yeni yılda zaten iptal edilmiş iade"yi söyler; silinen için karar bulunamadı. 7. SONUÇ: T1-58 KARARA UYGUN; T2-19 SORULUR.

SORU: Ocak'ta girdiğiniz iadeyi sildiniz. Sonra Devri Yenile'de asıl Aralık faturasını iptal etmek istediniz. Program "önce iadeyi iptal edin" diyor, dediğini yapınca da bitirmiyor. A (öneri): silinen iade hiç sayılmasın; denemede bedeli görülmedi. B: yalnız ileti düzelsin. C: Uç durum, böyle kalsın.

### V3) Devri Yenile'den sonra eskiyen KDV mahsubu Bilanço'da yok (ET-35, T3-60)
1. KOŞU: `v3.mjs` (`v3.txt`): Aralık'tan devreden KDV 1.120; devir; Ocak mahsubu yapıldı (ödenecek 1.880). Devri Yenile'de 320 KDV'li alış eklendi: Devreden KDV (190) 320, Ödenecek KDV (360) 1.880. Ters yön, 320 KDV'li alış iptal edildi: 190 EKSİ 320, 360 yine 1.880. KDV Özeti ikisinde de "Zincirle Uyuşmayan Mahsup Fişi" yazıyor. Bilanço'nun "Kesin Değil" nedenlerinde YOK (yalnız "Bilgi Amaçlı").
2. DOĞRUSU: ekleme 190 = 0, 360 = 1.560; iptal 190 = 0, 360 = 2.200 (kâğıt: 3.000 − 1.440 / 3.000 − 800).
3. SIKLIK: Ocak mahsubundan sonra Devri Yenile'de Aralık KDV'sini değiştiren ofis; bazen. Bilanço uyarısız 320 yanlış. Ocak'a dokunmadan Şubat mahsubu yapılırsa ekleme yönü kendiliğinden düzelir (190 0, 360 2.560); iptal yönü DÜZELMEZ (190 −320, 360 2.880; doğrusu 3.200), yani ödenecek KDV 320 eksik kalır.
4. ÇARE (koşuldu): Ocak mahsubunu geri alıp yeniden yapmak: 190 0, 360 1.560 / 2.200.
5. NEDEN: `server/lib/financial-vat-facts.mjs` vatFactsOf yalnız ayın kendi KDV'sine bakar (`server/lib/devir/preflight.mjs:706`), önceki aydan devredene bakmaz. ÇÖZÜM (`deneme-V3.patch`): fişin devredeni ile defterdeki 190 ayrılırsa var olan nedene satır: "Ocak 2027: Devreden KDV 1.120,00 TL iken 1.440,00 TL". Kopyada iki yönde çıktı, mahsup yenilenince kalktı. `mali-tablo-rapor-255` 15/15, `mali-tablo-devir-255` 12/12. Sayı değişmez, yalnız neden yazılır. Sonraki yıl devrinin ön denetimi (aynı işlevi okuyor) bu durumu görüyor mu: KOŞULMADI.
6. KARAR: karar bulunamadı (2.5.3–2.5.7 iş listeleri ve GECMIS-KARARLAR "Kesin Değil" ile arandı; 2.5.6-IS-LISTESI.md:449 yalnız bulgu satırı). 7. SONUÇ: SORULUR.

SORU: Ocak KDV mahsubunu yaptınız, sonra Devri Yenile'de Aralık'ın bir alışını iptal ettiniz. Ödenecek KDV 2.200 olmalıyken Bilanço 1.880 gösteriyor ve bir şey söylemiyor; yalnız KDV Özeti uyarıyor. A (öneri): Bilanço da "KDV Mahsubu Güncel Değil" desin, ayı ve tutarı yazsın. Bedeli: mahsup yenilenene kadar Bilanço bu nedeni gösterir. B: A + Devri Yenile bitince de söylesin (denenmedi). C: böyle kalsın.

### V4) Mahsup Et ile kapanan geçen yıl borcunun kesilen kısmı (ET-57) — TAM PLAN
- BUGÜN: `v4.mjs`, `v4-1.txt` (yamalı: `v4-2.txt`). Aralık satışı 400 ve alışı 400 birbirini kapatmış, 31.12 kilitli. Ocak'ta 1.000'lik satış (vade 20.02), 400'ü eski alışla Mahsup Et (10.01). 25.01'de:

  | Ekran | Bugün | Düzelince |
  |---|---|---|
  | Cari kartı, Cari Listesi, Ana sayfa gecikmiş, WhatsApp hatırlatma tutarı | 400 | 400 |
  | Vade Takip; Zil ve Takvim | yok | 10.01.2027, 400, gecikmiş |
  | Alacak Yaşlandırma | gecikmiş 0, Vadesi Gelmemiş 1.000 | 600 vadesi gelmemiş, 400 1–30 gün |
  | Nakit Akışı | 400, 20.02.2027 gününde | 400, 10.01.2027 gününde |

  Aynısı mahsuptan sonra devredilen dosyada da (`sonradan-devir`). Kilitsiz dosyada bütün ekranlar zaten 400. Sıklık: hem alıp hem satan carisi olan ve 31 Aralık'ı kilitleyen / devreden ofiste; bazen. Bakiye her yerde 1.000. Kayıp: tahsil edilecek 400 takip listesinde görünmez.
- ÇARE: kart ve Cari Listesi doğru okunur; listeyi düzelten çare denenmedi.
- NEDEN VE YERİ: (a) `server/routes/accounts.mjs:2667` RECEIVABLE_ITEM_ORIGINS'te "offset" yok; (b) openDueItems (:2669) kalemin satırını `account_entries`'te arar, `offset-cut:<mahsup>` orada yoktur (kaynak obligation-queue.mjs:1180, 1210). (c) Alacak Yaşlandırma AYRI neden: `server/lib/receivable-aging.mjs` reconcileReceivables kalan 400'ü faturasız harekete dağıtır; kesilen kısım hareket sayılmaz, tarih carinin fatura kaleminin vadesine (20.02) düşer. Nakit Akışı aynı işlevi okur.
- ÇÖZÜM (`deneme-V4.patch`; obligation-queue.mjs'ye DOKUNULMADI): accounts.mjs: köken listesine "offset"; satır `invoice_offsets`'ten (cari, gün, not; not boşsa "Mahsup Et") kurulur. receivable-aging.mjs: offsetCutsOf; yalnız mahsubu ve faturasız kalanı olan caride kesilen kısım mahsup günlü hareket olur. Vade Takip'e giren kalem Nakit Akışı'nda iki kez sayılmaz (skip).
- AYNI KODU KULLANAN YOLLAR: openDueItems → overview.mjs:383 (Nakit Akışı), :685 (Vade Takip, PDF / Excel); dues.mjs:53 (Zil, Takvim). reconcileReceivables → report-center.mjs:2129, overview.mjs:451. Mobil özet `/overview`u okur (mobile-sync.mjs:140), orada gecikmiş zaten 400 (telefon ekranı açılmadı). WhatsApp hatırlatma tutarı tek borç sırasından (accounts.mjs:106), değişmez. Bugün Yapılacaklar'ın hangi ucu okuduğu DOĞRULANMADI.
- NASIL BOZULUR?: mahsup silinir · mahsup iki kez kısmî · kilit geri alınır / yeniden konur · devirden önce / sonra mahsup · Devri Yenile · kesilen kısma sonradan tahsilat gelir (kısmî, fazla) · şüpheliye alınır · silinen cari · Tedarikçi carisi ("Verilen Avans" adı ve Karşılığını Yaz ÇIKMAMALI; isAdvanceItem "offset"i saymaz, koddan okundu) · Cari yetkisi olmayan kullanıcı · mahsup günü = bugün · satışın kilitli olduğu ters yön (koşuldu: alınan avans; Vade Takip 600, iki kodda aynı).
- TESTLER: `mahsup-kesilen-kisim-258.test.mjs`: kilitli, sonradan devir, kilitsiz, ters yön; her hücrede kart = Cari Listesi = Vade Takip = Zil = Yaşlandırma gecikmişi; tutarlar 400 ve kısmî 250. Yalnız kökeni ekleyen kod Vade Takip'te, yalnız accounts.mjs'i düzelten kod Yaşlandırma'da kırmızı olmalı. Denenen komşular (V1 + V3 + V4 yamalı kopyada, hepsi yeşil): devir-kta-is9-mahsup 9, kilit4b3-devir-mahsup-252 5, vade-takip-gecikmis-b8-250 5, b8b-250 13, yaslandirma-carisiz-evrak-250 4, devir-net-kalan-rapor-254 10, kapama-rastgele-223 3, devir-d4a11-yaslandirma 4, iki-kart-devir-254 100 (ilk koşu 80 sn sınırına takıldı, yeniden koşuldu; v2.5.3 etiketi isteyen iki grup atlandı). Kod aşamasında ayrıca bütün mutabakat / güvenilirlik testleri (ders 60) ve kahin-cari.
- ÇELİŞKİ DENETİMİ: S-KS35-6 = A (docs/2.5.2-IS-LISTESI.md:305, kesilen kısım "Verilen Avans 150"), S-K4B2-1 = A (:327, "kesilen kısım bağsız ödeme gibi … S96 = A ile tutarlı"), S96 = A (docs/2.5.0-IS-LISTESI.md:451, "takvim / zil / Vade Takip / nakit akışında AYRI KALEM … gecikmiş tutarı her ekranda aynı"). Çelişki yok: kart karara uygun, öbür ekranlar aykırı; düzeltme kararı uygular.
- DOSYALAR: server/routes/accounts.mjs, server/lib/receivable-aging.mjs, yeni test. BOYUT: küçük; bakiye değişmez ama borç görünümüdür → dar kontrol. obligation-queue.mjs'deki işi beklemez; orada `origin: "offset"` ve `offset-cut:` adı değişmemeli. Hız büyük veride ölçülmedi.
- SONUÇ: SORULUR (S-258-13'ün 7. satırında zaten soruluyor; A çıkarsa bu bölüm uygulanır).

SORU: Aralık'ta karşılıklı kapanmış 400 TL'lik alışı Ocak'taki satışla mahsup ettiniz. Kartta gecikmiş 400, Vade Takip'te hiç yok. A (öneri): Vade Takip, Zil, Yaşlandırma ve Nakit Akışı da 400'ü mahsup günüyle göstersin; bedeli, bu müşteriler için zilde yeni satır çıkar. B: yalnız raporlar düzelsin, zilde çıkmasın. C: böyle kalsın.

### V5) Eski sürümle yanlış fiyattan devredilmiş açılış
1. KOŞU: `v5.mjs` (`v5.txt`, `v5b.txt`); 20 halı × 100. 2.5.5 ve 2.5.6 aynı sonucu verdi:
   - A, 1.000'lik yanlış alış girilip iptal edilmiş: açılış 20.000. 2.5.7 açılınca DEĞİŞMİYOR, Bilanço'da nedeni yazmıyor. Düzeltmesiz Devri Yenile açılışı 2.000 yapıyor; ürün KARTI 1.000'de kalıyor (kartta değer 20.000, açılış 2.000).
   - B, yanlış kalem Düzenle ile faturadan ÇIKARILMIŞ: açılış 20.000; Devri Yenile de düzeltmiyor.
   - C, yanlış fiyat Düzenle ile 110 yapılmış: doğru (2.310). T, hatasız ürün: doğru.
   - Hiç devredilmemiş 2.5.6 dosyası 2.5.7 ile DEVREDİLİRSE: A açılışı 2.000 (kart 1.000 kalır), B yine 20.000 (sınır 7 bugün de yaşanır). Sınır 5 (2.5.2 öncesi) KOŞULMADI.
2. DOĞRUSU: A ve B 2.000 (yanlış alış hiç olmasaydı; S-255-18 = A).
3. SIKLIK: yılbaşı civarı yanlış fiyat girip silen ve devri 2.5.5 / 2.5.6 ile yapan ofis; seyrek. Kayıp: stok ve Bilanço ürün başına 18.000 fazla. Kullanıcı ürün kartında, Mizan'da (153) ve Bilanço'da görür. CHANGELOG.md:9 "Devri Yenile'yi bir kez çalıştırın" diyor: A'nın açılışını düzeltir, kartını düzeltmez; B'ye yetmez.
4. ÇARE (koşuldu): A: Devri Yenile + kartta Alış Fiyatı elle 100. B: devirden önce kart 100, Dönem Kilidi 31.12, devret → 2.000; devredilmişse Devri Yenile oturumunda kart 100, kilit 30.12'ye alınıp yeniden 31.12, Bitir → 2.000. ÇALIŞMAYANLAR: yalnız kartı düzeltmek (açılış 20.000), açılış satırını düzeltmek (409), Aralık girişini silip yeniden girmek (20.000).
5. NEDEN: `server/app.mjs:666` recoverDevirPrices yalnız Ocak'ta girilen Aralık belgesinin fiyatını tamamlar; yanlış açılışı aramaz. B'de 2.5.6'nın düzenleme izi çıkan kalemin fiyatını taşımaz (3-p2.md sınır 7). ÇÖZÜM: açılışta arşiv `stock-price.mjs` correctedPricesAt ile okunur, devrin açılışıyla farklıysa bir kez bildirim. Algılama denendi (`v5b.txt` son satır): A bulunuyor (100), B bulunamıyor, C ve T'de yanlış alarm yok. Bildirimin kendisi DENENMEDİ.
6. KARAR: S-255-18 = A (docs/devir/2.5.5-IS-LISTESI.md:73, 125): "iptal edilen / silinen alışın fiyatı yıl sonu devrinde sayılmaz"; S-256-2 = A'nın yorumu (docs/devir/2.5.6-IS-LISTESI.md:301): "karta ELLE yazılan fiyat, bugünkü gibi, kilitlendiği anda geçerlidir". Eski dosyanın kendiliğinden düzelmesi için kullanıcı kararı bulunamadı; 3-p2.md bunu bilinen sınır yazmış. 7. SONUÇ: SORULUR.

SORU: Tanesi 100 TL olan halıya Aralık'ta yanlışlıkla 1.000 yazıp alışı iptal ettiniz, devri eski sürümle yaptınız. 20 halı yeni yıla 2.000 yerine 20.000 TL ile geçti; program söylemiyor. A (öneri): program açılışta bir kez baksın, ürünü adıyla söyleyip Devri Yenile'ye ve kartın fiyatına yollasın. Bedeli: yalnız böyle ürünü olan ofiste tek bildirim; faturadan ÇIKARILMIŞ kalemi bulamaz, onun yolu sürüm notuna yazılır. B: yalnız sürüm notunda iki yol da yazsın. C: böyle kalsın.

## Koşulmayanlar
Ekran görüntüsü · tam test ve e2e · V4'ün büyük veride hızı · V3'te sonraki yıl devrinin ön denetimi · V5 sınır 5 ve bildirimi · T2-81 çözümü · T2-19 yamasında ikinci Devri Yenile ve geri yükleme.
