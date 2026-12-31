# 2.5.8 planı — kart ve ekran (9, 10, 11, 12)

Kod: /home/user/ofis---y-netimi (ürün kodu v2.5.7). Betikler ve çıktılar bu klasörde. Koşma: `HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=<klasör> node <betik> /home/user/ofis---y-netimi`.
Çözüm denemeleri ayrı kopyada yapıldı, kopya silindi; farklar `deneme-9.patch` ve `deneme-11.patch`.

### 9) Kart silinip geri yüklenince ret (A35 / G9)
- BUGÜN (koşuldu, `is9.mjs` → `is9.txt`): Müşterinin 900 TL borcu 3 × 300 taksitlendi. Müşteri 300 ödedi; para karttan değil cariden (+ Tahsilat) yazıldı. Kart 900 / 300 / 600, bakiye 600, Gecikmiş 0.
  Kart yanlışlıkla silindi. Silinenler › Geri Yükle: `409 … borç bu arada azaldı (taksitlendirilebilecek borç 600,00 TL, kartın kalanı 900,00 TL)`. Oysa hiçbir şey azalmadı.
  Kart gelmeyince bakiye 600 kalıyor ama hepsi GECİKMİŞ görünüyor (0 → 600). Alacak Yaz'da, karttan 200 + cariden 300'de, tamamı ya da fazlası cariden ödenmişken de ret; yalnız bütün para karttan alındıysa ya da hiç alınmadıysa kart geliyor.
  SIKLIK: bazen (yanlış silme seyrek; parayı cariden yazan ofiste her silinen kart böyle). KAYIP: vadeler, notlar, kart no gider; o arada müşteri gecikmiş görünür.
- NEDEN VE YERİ: `server/routes/plans.mjs:1212` `assertRestorable`; 1225 kartın kalanını yalnız KENDİ tahsilatıyla sayıyor (`total − netPaid`), 1227'deki serbest borç ise cariden ödenen parayı düşmüş hâliyle okunuyor. İki ölçü farklı.
  Kural 2.0.23'te kondu; o gün kartın Kalan'ı tek borç sırasından okunmuyordu, geri gelen kart ödenmiş faturayı yeniden açıyordu. Tek borç sırasıyla (2.5.0, S129 = A) bu neden kalktı.
- ÇÖZÜM (öneri A; denendi, `deneme-9.patch`, 49 satır): para ölçüsü `assertRestorable`'dan çıkar (dönem kilidi, devir ve silinmiş cari denetimleri aynen kalır). Yeni `assertRestoredFits(planId, user)` (`plans.mjs`),
  `trash.mjs` kart geri yüklemesinin işlemi içinde (satır 325'teki UPDATE'ten sonra) çağrılır: carinin bütün kartlarının GÖSTERİLEN Kalan'ı (`queueByLedger` + `shownTotalsOf`, `coverageOf` ile aynı döngü) bakiyeyi aşıyorsa 409, hiçbir şey yazılmaz.
  Ret cümlesi açık Türkçe: "Bu kart geri yüklenemez: taksitlendirdiği borç silinmiş, azaltılmış ya da başka bir taksit kartına alınmış (kartların kalanı …, carinin borcu …). Kalan borç için … yeni kart açın." Hata kodu `cover-exceeds` kalır.
  Saklama, göç, yeni alan yok; eski sürümde silinmiş kart için de çalışır.
  SONUÇ (`is9-S2.txt`, `is9d.txt`): on ret örneği kabul oldu. Kart silindikten SONRA para hareketi olan 6, şüpheli kayıtlı 1 ve faturalı 3 örnek hiç silinmemiş ikiziyle aynı sayıları verdi.
  Ret kalması gerekenler ret: borç silindi, borç 900 → 400 düzeltildi, aynı borca yeni kart açıldı (600 / 200 / 300 / 900), arada satıştan iade (bakiye 500, kart 1.000).
  İkiz karşılaştırması `test/ikiz/kos.mjs --tohum 3 --adet 40 --kapsam kart-sil-geri`: 2.5.7'de 40'ta 16 ret; denemede 40 / 40 aynı, ret 0.
  B SEÇİLİRSE (`deneme9a.patch`): silinirken serbest borç Silinenler özetine (`settings` `cash-hidden:plan:<id>`) yazılır, geri yüklerken karşılaştırılır. Tek başına YETMEZ (900 borca iki 900'lük kart çıktı, `is9b.txt`): toplam denetimiyle birlikte yazılır; 2.5.7'de silinmiş kart eski ölçüde kalır.
- AYNI KODU KULLANAN YOLLAR: Silinenler › Geri Yükle (`client/assets/admin.js:777`) tek çağıran; kart carisiyle birlikte dönerse aynı uç. `coverageOf` / `uncoveredDebt` (yeni kart sınırı) DEĞİŞMEZ.
  Geri gelen kartı okuyanlar: kart penceresi, cari kartı / listesi, Takvim, Vade Takip, WhatsApp tutarı, mobil özet, Mutabakat Testi (denendi: temiz).
- NASIL BOZULUR?: sil → para → geri · sil → ödeme sil → yeni kart → geri · iki kart, biri silinip geri · arada iade / fatura iptali / Borç Yaz azaltma · kapatılmış (Borçta Kalsın) kart · tamamı ve fazlası ödenmiş · şüpheli kayıtlı cari ·
  dönem kilidi · devirden önce silinen kartın yeni yılda geri yüklenmesi (denenmedi) · iki kişi aynı anda Geri Yükle · 2.5.7'de silinmiş kart · bölünmemiş kısmı olan iki kart (1. iş: Kalan zaten bakiyeyi aşıyor → toplam denetimi haksız reddeder; bu yüzden 1. işten SONRA birleşir).
- TESTLER: yeni `test/kart-geri-yukleme-258.test.mjs`: yukarıdaki örnekler ve ikizleri. "Hangi yanlış kod bunu geçerdi?" Denetimi büsbütün kaldıran kod → "yeni kart 900", "borç silindi" ve "iade" satırları yakalar; kendi kalanına bakan eski ölçü → ilk satır yakalar.
  `test/fixtures/ikiz-257.mjs:45`teki `acik` işareti silinir (kısa koşu yolu açar). Beklentisi A ile DEĞİŞECEK üç yer: `bulgu-223` "2. tur #4" ve "3. tur", `kart-kalan-sinir-255` L16 (üçü de "arada para alınmışsa ret" ister; denemede yalnız bunlar kırmızı).
  Denemede yeşil görülen komşular: ikiz-geri-alma-257 4/4, trash 8/8, kart-borc-gorunum-257 26/26, inceleme-226 35/35, silinenler-donem-kilidi-244 8/8, tyk-son-250 20/20. Ayrıca koşulacak: kart-borc-iade-257, kapama-rastgele-223, kasa-acilis-silinenler-ozet-b8-250, banka-210-yargic, mutabakat* ve guvenilirlik*.
- ÇELİŞKİ DENETİMİ: 2.0.23 (GECMIS-KARARLAR:765 "borcu azalmış kart geri yüklenmez") · BM-255-KB-2 (2.5.5-IS-LISTESI:268, "borç arada azaldıysa kart geri gelmez"; kâhin de böyle) · para-3-girdi.md:59 L16 ·
  BM-255-KART-GERI-YUKLE (2.5.5-IS-LISTESI:365, "ölçü silindiği andaki Kalan olmalı") ↔ İKİZ KARŞILAŞTIRMASI (kullanıcı 25.12.2026: geri alınan işlem hiç yapılmamış gibi olur). A, "arada para alınmışsa" kısmında eski kararla ÇELİŞİR → sorulur. A seçilirse kâhinin bu kuralı da güncellenir.
- DOSYALAR: server/routes/plans.mjs, server/routes/trash.mjs; test/kart-geri-yukleme-258.test.mjs (yeni), test/fixtures/ikiz-257.mjs, test/bulgu-223.test.mjs, test/kart-kalan-sinir-255.test.mjs.
- BOYUT VE RİSK: küçük; para çekirdeği (kart Kalan'ı). 1 ve 2. işle aynı ajan, 1'den sonra.
- SORU: Müşterinizin 900 TL borcunu 3 × 300 taksitlendirdiniz; 300'ünü cariden tahsil ettiniz. Kartı yanlışlıkla sildiniz. Bugün program kartı geri vermiyor; A ve B bunu düzeltir. Aralarındaki fark: kartı sildikten SONRA müşteri 200 TL daha öderse ne olsun?
  A) Kart yine geri gelsin, 200'ü taksitten düşsün: kart 900 / 500 / 400, bakiye 400 — hiç silinmemiş gibi (ÖNERİ; kural "geri alınan işlem hiç yapılmamış gibi olur" ve en basit yol).
  B) Yanlış silinen kart geri gelsin; ama sildikten sonra para alındıysa bugünkü gibi gelmesin, kalan borca elle yeni kart açılsın.
  C) Uç nokta, böyle kalsın: parası cariden yazılmış kart silinirse geri gelmez.
  Borç silinmiş, azaltılmış ya da aynı borca yeni kart açılmışsa A'da da B'de de kart geri gelmez.
- SONUÇ: SORULUR (hatanın kendisi kesin; yalnız "sildikten sonra para alınmış" hâli eski kararla çelişiyor).

### 10) Açık kartta plan değişince elle verilen vade ve not sessizce bölünüyor (G24)
- BUGÜN (koşuldu, `is10.mjs`, `is10b.mjs`): 900 TL'lik fatura 12.01 / 12.02 / 12.03 × 300. Müşteri söz verdi: 2. taksit 25.02'ye alındı, "söz verdi" yazıldı. Faturada Düzenle ile taksit sayısı 3 → 4 yapıldı.
  Kaydedince: `12.01: 225 | 12.02: 225 | 12.03: 225 | 12.04: 225`; 25.02 ve not gitti. Onay penceresi bunu söylemiyor.
  Aynı kayıp: ilk vade 12.01 → 20.01 · aralık 1 → 2 ay · müşteri değişince · Açık Hesap'a dönünce (kart kalkar) · fatura tarihi, elle öne alınmış vadenin (06.12) sonrasına (08.12) alınınca.
  Kayıp YOK: hiçbir şey / yalnız not değişince, tutar 900 → 960 (fark son taksite), peşin 100 alınınca.
  SIKLIK: bazen. KAYIP: müşteriye verilen vade sözü kaybolur, müşteri erken gecikmiş görünür; kullanıcı fark etmez.
- NEDEN VE YERİ: `server/routes/invoices.mjs:3603` `touchedCardDelta` plan değiştiyse null döner → 3925 eski kart kaldırılır, 3928 yeni kart kurulur. Bu doğru davranış; eksik olan uyarı.
  `client/assets/hof-invoices.js:2674` `closedPlanText` yalnız KAPATILMIŞ kartı (`modifyPlanClosed`) anlatıyor.
- ÇÖZÜM: davranış değişmez, pencere söyler. (1) `invoices.mjs:1578` fatura ayrıntısındaki `plan`'a, yalnız açık ve elle dokunulmuş kartta, `handSet: <en erken taksit vadesi>` eklenir; "dokunulmuş" ölçüsü `touchedCardDelta`'nın `shape(...)` karşılaştırmasından
  çıkarılan ortak küçük işlevdir (iki yerde iki ölçü olmaz). (2) `hof-invoices.js:738`de saklanır; 1943 `planKeyOf`'un müşteri + ödeme biçimi + taksit alanları değiştiyse ya da yeni fatura tarihi `handSet`'ten sonraysa onay metnine eklenir:
  "Bu faturanın taksitleri yeni ödeme planına göre eşit bölünür; taksitlere elle verdiğiniz vade ve açıklamalar silinir." Açık Hesap'ta: "Bu faturanın taksit kartı kaldırılır; taksitlere elle verdiğiniz vade ve açıklamalar silinir."
  Tutar ya da peşin değişikliği tek başına cümle göstermez. Elle vadeyi yeni plana taşımak ÖNERİLMEZ: 4 taksitte 25.02'nin hangi taksit olacağı belirsizdir.
- AYNI KODU KULLANAN YOLLAR: fatura Düzenle tek yol. Kart penceresindeki Otomatik Dağıt zaten "Mevcut taksitler silinir" diyor (`hof-plans.js`, `distributePlan`). Stoktan taksitli satışta Düzenle yok. Mobil faturayı düzenlemez.
- NASIL BOZULUR?: dokunulmamış kartta cümle çıkması (yanlış uyarı) · yalnız not / tutar / peşin değişince çıkması · kapatılmış kartın cümlesiyle iki kez yazılması · plan değiştirilip geri alınınca çıkması · dövizli fatura · formu açıkken başkasının vade değiştirmesi (sürüm denetimi faturayı kapsar, kartı kapsamaz: denenecek) · 2.5.7'den gelen dosya.
- TESTLER: yeni `test/plan-degisince-uyari-258.test.mjs` (sunucu `handSet`'i on hâlde + saf istemci kararı) ve `test/e2e/senaryo-dkfix-250.mjs`'e açık kart adımı (pencere cümlesi OKUNUR). "Hangi yanlış kod bunu geçerdi?" Her düzenlemede uyaran kod → "yalnız tutar" ve "dokunulmamış kart" satırları yakalar.
  Komşular: gunluk-255 (G3-1…G3-7), kucuk-257, fatura-duzenle-sira-255, senaryo-dokunmadan-fatura.mjs, senaryo-gunluk-255.mjs, yazim-duzeni.
- ÇELİŞKİ DENETİMİ: S-255-16 = A (2.5.5-IS-LISTESI:71, 125: TUTAR değişince elle verilenler durur) · S246 = B, S249 = A (aynı satır) · S235 = B ve S-256-4 (2.5.6-IS-LISTESI:319, 361–362: kapatılmış kartta plan değişince pencere söyler) ·
  kılavuz: "Formda taksit sayısını, ilk vadeyi ya da aralığı da değiştirirseniz taksitler yeniden bölünür." Aykırı karar yok; cümle S235 = B'nin açık karttaki karşılığıdır.
- DOSYALAR: server/routes/invoices.mjs, client/assets/hof-invoices.js; test/plan-degisince-uyari-258.test.mjs (yeni), test/e2e/senaryo-dkfix-250.mjs.
- BOYUT VE RİSK: küçük; para çekirdeği değil. Çözüm DENENMEDİ (yalnız bugünkü davranış koşuldu). invoices.mjs'e dokunan işle aynı ajana.
- SONUÇ: YAPILIR.

### 11) Taksit yetkisi olmayan kullanıcı kartın adını ve tutarını görüyor
- BUGÜN (koşuldu, `is11.mjs` → `is11.txt`; üç rol, Taksit Kartlarını Görme kaldırılmış): Taksitler penceresi 403. Ama aynı kişi Cari'den Hasan Çınar'ı açınca kartın adını, toplamı 7.777, ödenen 1.111, kalan 6.666, sıradaki taksiti 05.11.2026 / 2.222 görüyor.
  SIKLIK: seyrek (dört hazır rolde bu yetki açık; yalnız yönetici kaldırdıysa). KAYIP: yöneticinin kapattığı bilgi açık kalır; sayı yanlış değil.
- YER YER (bugün → öneri A):

| Yer | Bugün | Öneri |
|---|---|---|
| Cari listesi, mobil cari listesi | Taksitten Kalan, kart sayısı, geciken, sıradaki taksit | gizlenir; Bakiye ve Gecikmiş Borç kalır |
| Cari listesi PDF / Excel, Grup Özeti (ekran, PDF, Excel) | "Taksitten Kalan", "Geciken Taksit" sütunu | sütun gizlenir |
| Cari kartı, kayda bağlı cari, mobil cari kartı | Taksit Kartları bölümü, Taksitten Kalan kutusu | gizlenir |
| Cari kartının hareketleri, Ekstre PDF (mobil dahil) | "GİZLİKART · 2 taksit", borç 7.777 | satır ve tutar kalır, yalnız kartın adı yazılmaz |
| + Tahsilat seçicisi | "Taksite Yaz · kart adı"; basınca 403 (okundu, koşulmadı) | seçici gelmez; para cariye yazılır, vade sırasıyla taksiti kapatır |
| Cari arama | sızıntı YOK: kart adıyla 0 sonuç, yalnız bakiye (listedeki "aramada" sözü tutmuyor) | değişmez |
| Kasa ekranı ve PDF | taksit tahsilatının yanında kart adı | satır kalır, kart adı yazılmaz |
| Fatura kartı | "Taksit Kartı: ad · tutar" | ad ve bağlantı yazılmaz |
| Çek / Senet listesi, kartı, Excel | "Taksit: ad" (okundu, koşulmadı: cheques.mjs:81, 893) | ad yazılmaz |
| Tahsilat Takvimi, zil, kayıt detayındaki taksit bölümü | temiz (2.5.7) | değişmez |
| Vade Takip, Nakit Akışı, Ekstre, Mizan, bütün raporlar | yalnız Finans Raporları yetkisi olana | değişmez: 2.5.7'de aynı ölçüyle böyle yapıldı (6-p5.md:85) |
| Değişiklik Geçmişi, `/state` olayları, Silinenler | kendi yetkileriyle ad ve tutar | değişmez: K1 seçimi, "izin kendisinde yazan ad, geçmişi görene görünür" (1-k1.md:68) |
| Görevler, ana ekran kutuları | temiz | değişmez |

  Bakiye ve Gecikmiş Borç KALIR: cari yetkisi olan kişi müşteriye borcunu söyler, para alır; hareket satırının tutarı da kalır, yoksa satırların toplamı bakiyeyi tutmaz ve müşteriye verilen ekstre eksik olur.
- NEDEN VE YERİ: `server/routes/accounts.mjs:399` `viewOf`, 743 `pageOf`, 810 `groupSummaryColumns`, liste PDF / Excel uçları kart alanlarını yetkiye bakmadan gönderiyor; ekran (`hof-accounts.js:429–430, 488, 622–625, 2069`) olanı çiziyor. Kart adı satıra `server/lib/accounts.mjs:166`da yazılıyor.
- ÇÖZÜM (denendi, `deneme-11.patch`, 40 satır: cari listesi, cari kartı, ekstre, mobil): iç hesap (`detail`, `list`) DEĞİŞMEZ; yalnız dışarı giden yanıtta yetki yoksa alanlar çıkarılır (`viewOf`, `pageOf`). Denemede bu yollar temizlendi; bakiye 11.106 ve Gecikmiş 4.343 aynen.
  Kalan yerler aynı kalıpla: PDF / Excel / Grup Özeti sütunları, `totals.planRemaining`, `plan=has` süzgeci, `cash.mjs` (218 ve 231), fatura ayrıntısı, çek listesi. Ekranda `HOF.can("plans.view")` yoksa sütun, kutu, süzgeç ve bölüm çizilmez.
- AYNI KODU KULLANAN YOLLAR: `detail` / `list`'i WhatsApp, kapama, kart kırpma, toplu taksit, devir ve raporlar da okur → oralara dokunulmaz. Mobil özet aynı uçlardan beslenir (`server/lib/mobile.mjs:87–91`).
- NASIL BOZULUR?: yetkisi olanın yanıtı bir bayt bile değişirse · iç çağıran kartsız cari alırsa (kart kırpılmaz, para hatası) · Taksit Tahsilatı Girme açık, Görme kapalı kişi · özel rol · yetki ekran açıkken değişince · kart adı cari adıyla aynıysa adın yanlış yerden silinmesi · arşiv kipi · telefonda "Tahsilat Yeri".
- TESTLER: `test/yetki-257.test.mjs` yanına yeni `test/taksit-yetkisi-258.test.mjs`: is11'in taraması kalıcı olur (ayırt edici ad ve tutar; bütün GET uçları; izinli yerler listede yazılı) + yetkili kişinin yanıtı önce / sonra aynı. "Hangi yanlış kod bunu geçerdi?" Yalnız ekranda gizleyen kod → uç taraması yakalar.
  Komşular: yetki-gorunurluk, vade-takip-kaynak-yetki-210, kullanici-yetki-210, mobil-247, mobil-ozet-247, mobil-yazma-247, kart-kalan-sinir-255; ekran: senaryo-cari-243, senaryo-mi2-251, senaryo-mobil-247.
- ÇELİŞKİ DENETİMİ: 2.5.6-IS-LISTESI:538 ve 6-p5.md:85 (takvim, zil, Vade Takip) · 2.4.3 C14 (banka adları) · 1-k1.md:68 · permissions.mjs:32 "herkes kartları görür" (yalnız varsayılan) okundu. Cari kartındaki taksit özetini isteyen eski karar S142 = A yalnız sayının kaynağını söyler. Aykırı karar yok; ama hangi yerlerin gizleneceğine dair karar da yok → sorulur.
- DOSYALAR: server/routes/accounts.mjs, cash.mjs, cheques.mjs, invoices.mjs; client/assets/hof-accounts.js, hof-invoices.js, hof-cheques.js, hof-workspace.js; test/taksit-yetkisi-258.test.mjs (yeni). Mobilde boş liste yeterli (yazma.js:64), değişiklik beklenmiyor.
- BOYUT VE RİSK: orta (çok yer, küçük değişiklik); para çekirdeği değil. 18. iş (mobil cari listesi) aynı uçlara dokunur → aynı ajan ya da art arda.
- SORU: Yönetici bir personelden "Taksit Kartlarını Görme" yetkisini kaldırdı. Personel Taksitler'i açamıyor; ama Cari'de Hasan Çınar'ı açınca 7.777 TL'lik taksit kartını, kalanı 6.666'yı ve sıradaki taksiti görüyor. Ne görsün?
  A) Taksit kartı bilgisi (ad, toplam, kalan, sıradaki taksit) her yerde gizlensin; Bakiye 11.106, Gecikmiş Borç 4.343 ve hareket satırlarının tutarı görünsün (ÖNERİ: müşteriye borcunu söyleyip para alabilir, ekstre tam kalır).
  B) Gecikmiş Borç da gizlensin (personel arayan müşteriye "gecikmiş borcunuz var" diyemez).
  C) Uç nokta, böyle kalsın: yetki yalnız Taksitler penceresini kapatır; Yetkiler'deki açıklamaya "cari kartındaki taksit bilgisi görünmeye devam eder" yazılır.
- SONUÇ: SORULUR.

### 12) Geri açılan kart açık ekranda kendiliğinden yenilenmiyor
- BUGÜN (koşuldu, iki kullanıcı, gerçek tarayıcı; `is12.mjs` → `is12.txt`): ÜRETİLEMEDİ, ekran YENİLENİYOR. 900 borç, 900'lük kart, 900'ü karttan ödendi; Borç Yaz silindi → kart Kapatıldı; geri yüklendi → kart yeniden açıldı.
  Kart penceresi açık duran öbür kullanıcı (Ayşe) ve aynı kullanıcının öbür sekmesi 3,5 saniye içinde kendiliğinden "Tamamlandı"ya döndü. Kesinti olan (900 → 0 → 900) kartta da öyle.
- NEDEN VE YERİ: gözlem yarım doğru. `server/routes/plans.mjs:2559` tutarı kesilmemiş kartı `ids`'e koymuyor, bu yüzden "kart değişti" olayı gitmiyor (`accounts.mjs:2926`). Ama aynı işlem "cari değişti" (2924) ve herkese "genel değişti" (`overview.mjs:67–78`) olayını yayımlıyor;
  Taksitler penceresi ikisini de dinliyor (`hof-plans.js:1591–1603`). Olay izi: Ayşe `accounts:cari, cash, overview:accounts+cash`; yönetici sekmesi `overview:accounts+cash`.
- ÖBÜR GERİ YÜKLEMELER (koşuldu, `is12b.mjs` → `is12b.txt`): cari tahsilatı, karttan tahsilat, veresiye stok satışı, stoktan iade, alınan çek. Beşinde de açık kart penceresi ve açık cari penceresi kendiliğinden yeni sayıya geçti. Fatura (sayı değiştirmez), şüpheli kayıt ve silinen kartın kendisi ekranda denenmedi; olayları okundu (cari / kart olayı yayımlanıyor).
- ÇÖZÜM: gerekmez. İstenirse tek satır: yeniden açılan kart da `ids`'e eklenir; kullanıcının gördüğü hiçbir şey değişmez.
- AYNI KODU KULLANAN YOLLAR: `regrowForDebt`'i yalnız `accounts.restoreEntry` çağırır.
- NASIL BOZULUR?: canlı bağlantı kopukken (yeniden bağlanınca `resync`; denenmedi) · sekme gizliyken (görünür olunca yenilenir; okundu).
- TESTLER: yok. `is12b.mjs` 2.5.7'de yapılmayan ekran testlerine örnek olarak alınabilir.
- ÇELİŞKİ DENETİMİ: 2.5.7-IS-LISTESI:282 (kaynağı) ve SONRAKİ SÜRÜME BIRAK kuralı (kullanıcının gördüğünü değiştirmeyen iş açılmaz) okundu; aykırı yok.
- DOSYALAR: yok. BOYUT VE RİSK: yok.
- SONUÇ: ÇIKSIN (ekran yenileniyor; listedeki söz sunucudaki eksik olaya bakılarak yazılmış). Kullanıcıya bir cümleyle söylenir.

## Yeni bulgu
Program hatası bulunmadı. İki not:
1. Aynı gün içinde 900 borç, 900'lük kart, Alacak Yaz 900, sonra borç silinince kart "açık" kalıyor (`bulgu-a-ayni-gun.txt`); ertesi gün silinince kapanıyor (`bulgu-a.txt`). Kalan ikisinde de 0; sayı doğru, yalnız durum etiketi farklı.
2. Saat dondurulmuş testte (`bulgu-a-donuk.mjs`, `is12.txt` üçüncü örnek) kart Kalan 900 gösteriyor; akan saatte 0. Test ortamı etkisi, bulgu değil (ders 14).

## Denenmeyen
9: B yolunun iki denetimi birlikte; devirden geçmiş silinmiş kart; mutabakat / güvenilirlik testleri. 10: çözüm (cümle) yazılıp koşulmadı. 11: Kasa, fatura, çek, PDF / Excel sütunları ve ekran tarafı yazılmadı; çekli kart verisi kurulmadı. 12: kopuk bağlantı.
