# `tablo-m` — İŞ EMRİ: ORTAK PARÇA (iskelet + rapor altyapısı) + GELİR TABLOSU + BİLANÇO (2.5.5)
Satır numaraları 4dc6c5185 ağacındandır; kayarsa işlev adına bakılır. Kısaltmalar: FS = server/lib/financial-statements.mjs · FSR = server/routes/financial-statements.mjs · FSW = server/lib/financial-statements-worker.mjs · RC = server/routes/report-center.mjs ·
RCC = client/assets/hof-report-center.js · RD = server/routes/reports-defter.mjs (`tablo-b` yazar) · AL = server/lib/account-ledger.mjs (`tablo-b` yazar). HAZIR SAYILAN ZEMİN: 611 hesabı, 600 / 602'nin yeni adları, Gelir Tablosu'nun Ç6-ÖN düzeltmesi (`incomeStatementOf`'un `else` kolu).

## 1. KARARLAR
- Kullanıcı 23.12.2026: "2.5.5 sürümünde bilanço işleri de vardı. Kontrol et o işlerde dahil".
- Hangi hesabın hangi satıra girdiği, tutar formülleri ve satır adları programda HAZIRDIR; değiştirilmez.
- S208 = B: iki yıla taşan aralık reddedilir; ekran böyle aralık istemez. S-C6ON-1 = A: Dönem Kilidi yokken etkin Kural Farkı Düzeltme Fişi varsa iki tabloda "Kural Değişikliği Farkı" nedeni fişin tamamıyla + "Fişi Ters Kaydedin".
- BM-C6ON-1 (2): alt defter farkı yüzünden kalan hesaplanamıyorsa Gelir Tablosu da nedeni ham farkın kendi hesaplarına düşen kısmıyla yazar. (3): kalan 0 ve ham fark yoksa neden de bilgi satırı da yok. (7): onay bekleyen açılış, sınıflandırılmamış tahsilat ve güncel olmayan KDV mahsubu YALNIZ BİLANÇO'nun nedenidir.
- EK-2 soru 34: önceki yılın mahsupsuz ayı Kesin Değil nedenidir; tablonun kendi yılının biten mahsupsuz ayı yalnız BİLGİdir.
- Defter Türü (çekirdek planı §5): "Mevcut şirketlerde 'Seçilmedi': ilk Bilanço / Gelir Tablosu açılışında sorulur; sessiz çıkarım yok"; öteki türlerde ve "Seçilmedi"de üst başlıkta "Bilgi Amaçlı". Soru penceresi yalnız `invoices.settings` yetkilisine; öbürlerine "Seçilmedi — Bilgi Amaçlı".
- Kalıcı ürün kararları: ekran = PDF = Excel; altta TOPLAM; ilk açılış "Bu Yıl", son dönem hatırlanır; boş dönemde ipucu; Muhasebe rolü görür; programın ürettiği adlarda her sözcüğün ilk harfi büyük, bağlaçlar küçük.
- BAŞ MİMAR KARARLARI (teslim notunda gösterilir): hız sınırı Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn · dipnot 3'ün yeni cümlesi (3.6) · açık ekran bu raporlarda kendiliğinden yeniden hesaplanmaz, tek satır not yazar (3.3) · Kesin Değil sayımına "Bilgi Amaçlı" da girer (kural kitabı §7.4 onu neden sayar), yani Defter Türü Bilanço Esası olmayan şirkette Durum hiçbir zaman "Kesin" olmaz.

## 2. BUGÜN NASIL
- Hesap var, ekran yok: `incomeStatementOf` FS:465, `balanceSheetOf` FS:899; saf hesaplar `incomeStatement` FS:213, `balanceSheet` FS:609 (devrin planı da bunları çağırır). Neden toplayıcısı `notFinalReasons` FS:150, dipnotlar `footnotes` FS:190. Uçlar ve önbellek FSR (`compute`, en çok 8 sonuç); iş parçacığı FSW.
- `runFinancialWorker` (FSR:18) açtığı iş parçacığını kapanışta kimseye bekletmez ve sayısını sınırlamaz. Rapor Merkezi'nin iş parçacığı yöneticisi `createReportRunner` (server/lib/report-runner.mjs) ikisini de yapar; hata iletisini `http` / `status` / `message` / `extra` alanlarıyla bekler.
- Rapor Merkezi: `run()` RC:3390 tek veri üretir; ön izleme (ilk 200 satır, RC:3442), PDF (RC:3459) ve Excel (RC:3467) aynı veriden. `footers` verilmezse toplam KENDİLİĞİNDEN hesaplanır (RC:3402). `queryOf` RC:3375 listede olmayan süzgeci SESSİZCE düşürür. `rowMarks` PDF ve Excel'e gitmez.
- PDF'in satır bölücüsü (server/lib/pdf-write.mjs `wrap`) ve Excel'in `typedCell`'i (server/lib/xlsx-write.mjs:37, `trim`) hücrenin başındaki boşluğu ATAR; ekranda HTML de birleştirir → girinti metnin içine boşluk konarak yapılamaz.
- İstemci: dönem düğmeleri RCC:23-42, `presetRange` RCC:51, hafıza RCC:222-246, `select` RCC:248, süzgeçler RCC:290, çizim `renderMain` RCC:405, `typedRange` RCC:506, `applyRange` RCC:520, `syncControls` RCC:548, `run` RCC:567, kendiliğinden yenileme RCC:662. İstek süresi 30 sn (`HOF.api`, seçenek `timeoutMs`).
- Arşiv: `openArchive(şirket, yıl)` (server/app.mjs:942) arşivin göçünü ve bütünlük denetimini yapıp örneğini verir; örneğin `context.financialStatements`'ı vardır. Devredilmiş yıllar `devirYearsOfSetting(store.setting(DEVIR_YEARS_KEY, ""))` (server/lib/devir/archives.mjs): `[{ year, cutoff }]`.
- KDV ayları: `kdvMahsupsuzAylar` (server/lib/devir/plan-reader.mjs:807; `tablo` nesnesini doldurur) ve `kdvMahsupSonrasiAylar` (server/lib/devir/preflight.mjs:683); plan-reader.mjs:763-765 ikisini art arda çağırır. plan-reader FS'i içe aktarır → FS bu dosyayı İÇE AKTARAMAZ (döngü).

## 3. YAPILACAK
### 3.1 İLK COMMIT — İSKELET (`tablo-b` yalnız bunu bekler; aşağıdaki adlar ve biçimler KESİNDİR)
Yeni dosyalar:
1. `server/lib/gl-names.mjs` (TAM yazılır, bir daha değişmez): `subNamesOf(store)` → `{ "102.01": "Örnek Bank · Ana Hesap", … }`: `PLAN_SUBS`, `GT_SUB_NAMES` (770.90 ve 649.90'da bu ad geçer), `UNASSIGNED_SUBS`, `DOCUMENT_SUB_NAMES` (server/lib/cheque-gl.mjs), `bank_accounts` (gl_sub → "banka · ad"), `pos_terminals` (gl_sub → ad);
   iki tablo yoksa atlanır; silinmiş hesabın adı da gelir. `glChoices(store)` → `[["100", "100 Kasa"], ["102", "102 Bankalar"], ["102.01", "102.01 Örnek Bank · Ana Hesap"], …]`: `CHART`'ın bütün ana hesapları kod sırasıyla, her birinin altında alt hesapları. Tutar DÖNMEZ. `GT_SUB_NAMES` FS'ten alınır; FS bu dosyayı içe aktarmaz.
2. `server/lib/account-ledger.mjs` (boş gövde; `tablo-b` doldurur): `export function accountLedgerOf({ store, ledger, hesap, cari = "", from = "", to = "" })` → `{ hesap, cari, from, to, devredenMinor: 0, satirlar: [], donem: { borcMinor: 0, alacakMinor: 0 }, sonMinor: 0 }`. Satır biçimi:
   `{ id, tarih, islem, aciklama, account, sub, party, borcMinor, alacakMinor, bakiyeMinor }` (kuruş, tamsayı; borç artı).
3. `server/routes/reports-defter.mjs` (boş gövdeler; `tablo-b` doldurur): `defterReports(ctx)` → rapor tanımları dizisi (iskelette yalnız `buyuk-defter`, satırsız); `yevmiyeSuz(entries, hesap)` → iskelette `entries`'i aynen döndürür; `hesapBaglami(store)` → `{}`; `hesapHucresi(line, entry, baglam)` → `line.sub || line.account`.
4. `server/routes/reports-mali.mjs`: `maliReports(ctx)` → `gelir-tablosu` ve `bilanco` tanımları (iskelette satırsız).
`ctx` = `{ store, today, rangeOf, rangeText, openingDay, money, dayText, canUser, financialStatements }`; ilk altısı RC'nin kendi yardımcılarıdır, `financialStatements` işlevdir.
RC'ye iskelette girenler:
- `GROUP_ORDER` (RC:537): "Mali Tablolar", "Ana Defter"in hemen ÖNÜNE. `REPORTS`'a `...maliReports(ctx)` Hesap Planı Mizanı'ndan önce; `...defterReports(ctx)` Yevmiye Defteri tanımının hemen ardına.
- `queryOf` listesine `"glAccount"`. Katalog yanıtında (RC:3408) `choices.glAccount = glChoices(store)`: yalnız listede `glAccount` süzgeçli rapor varsa; banka seçenekleri olmayan kullanıcıda da `choices` bu alanla döner. Eski karar 2.4.3 C14 (RC:3413: banka hesabı seçenekleri yalnız Banka Raporları yetkisine) KORUNUR: `bank.reports` yetkisi yoksa banka ve POS alt hesapları seçicide de, raporun alt başlığında ve satırlarında da ADSIZ, yalnız kodla ("102.01") yazılır. Rapor tanımındaki `agir: true` kataloğa aynen geçer.
- Yevmiye (RC:812): `params: ["range", "glAccount"]`; döngü `yevmiyeSuz(ledger().book({ from, to }), query.glAccount)` üzerinden; hesap hücresi `hesapHucresi(line, entry, baglam)`. Süzgeç boşken çıktı bayt bayt bugünkü.
- `run()` (RC:3406) yalnız VERİLMİŞSE şu alanları da döndürür: `dipnotlar: string[]` · `uyari: string` · `defterTuru: { kod, ad, sor }` · `rowLinks`. Raporun `build`'i `rowLinks`'i İŞLEV olarak verir: `rowLinks(n)` → ilk n satır için `null` ya da hedef. Ön izleme ucu `rowLinks: data.rowLinks(200)` yazar; PDF ve Excel uçları kullanmaz. Öbür raporların yanıtı bayt bayt aynı kalır.
- Hedef biçimi: `{ tur, id }`, tur ∈ `fatura`, `taksit`, `cari`, `cek`, `stok`, `banka`, `kasa` (kasa'da id yok) ya da `{ tur: "buyuk-defter", hesap, from, to }`.
- `registerReportCenter`'a `financialStatements = () => null` (app.mjs:747'de `() => context.financialStatements`).
FSR / FSW'ye iskelette girenler: iş türleri `income-columns` ve `balance-columns` (`columns: [{ from, to }]` / `[{ date }]` → aynı sırada dizi) ve `account-ledger` (`{ hesap, cari, from, to }` → `accountLedgerOf`). FS'e `incomeColumnsOf` ve `balanceColumnsOf` aynı commit'te girer (iskelette her sütun için var olan işlevi çağırır): FSW olmayan ad içe aktarırsa üç rapor da açılmaz.
Stil sınıfları: `rowMarks` değerleri `ara`, `kalem`, `hesap`, `alt` → `tr.is-ara`, `tr.is-kalem`, `tr.is-hesap`, `tr.is-alt`; düğme sütunu `td.hof-rc-link`; dipnot kutusu `.hof-rc-dipnot`; kırmızı uyarı `.hof-rc-uyari`; değişti notu `.hof-rc-degisti`.

### 3.2 İş parçacığı, önbellek, kapanış
1. FSR `runFinancialWorker` kalkar; yerine `createReportRunner({ entry: ENTRY, max: 2, timeoutMs: 10 * 60_000 })`, yalnız veri dosyası yolu varsa. Bellek içi veri ve açık işlem bugünkü gibi yerinde hesaplanır.
2. FSW'nin hata yanıtı runner'ın biçimine geçer: durumu 500'den küçük hata `{ ok: false, http: true, status, message, extra: { code } }`, öbürü `http: false` + `name`, `stack`. Var olan uçların hata kodu ve cümlesi değişmez.
3. Süren iş paylaşılır: anahtar → söz haritası; aynı anahtarla ikinci istek yeni hesap başlatmaz; söz bitince silinir. Anahtar boşsa (sayaç okunamıyorsa) paylaşım yok.
4. `account-ledger` sonucu 8'lik önbelleğe GİRMEZ; ayrı, TEK sonuçluk önbelleği vardır (aynı anahtar kuralı).
5. Dönüşe `close({ reason })` eklenir. app.mjs'te İKİ yer: açılış hatası için :749'un ardına `undo.push(() => context.financialStatements?.close())`; gerçek kapanış için `close()` içinde :1694'ün ardına `await context.financialStatements?.close({ reason })` (veri tabanı kapanmadan önce). Yalnız `undo` yazmak YETMEZ. Dönüşe test için `stats` (runner'ınki) konur.

### 3.3 İstemci (RCC, hof-ui.css)
1. Dönem takımları (`presetsOf`): `presets: "fiscal"` → Bu Ay (`thisMonth`) · Geçen Ay (`lastMonth`) · Bu Çeyrek (`thisQuarter`) · Geçen Çeyrek (`lastQuarter`) · Bu Yıl (`thisYear`) · Geçen Yıl (`lastYear`). `presets: "asOf"` → Bugün (`today`) · Geçen Ay Sonu (`lastMonthEnd`) · Geçen Yıl Sonu (`lastYearEnd`). İkisinde de "Tüm Zamanlar" YOK.
   Yeni adların aralığı `presetRange`'e eklenir; asOf düğmelerinde from = to = o gün.
2. `asOf` raporda TEK kutu "Tarih" çizilir (Başlangıç yok). `typedRange`, `applyRange`, `syncControls` bu kipi bilir: from = to = kutudaki gün; geçmiş tarih yazılınca "Başlangıç tarihi bitiş tarihinden sonra olamaz" ÇIKMAZ. Boş kutu: "Tarihi yazın".
3. `fiscal` raporda `typedRange` geçersiz sayar ve istek gitmez: iki yıla taşan aralık → `Gelir Tablosu tek mali yıl içinde hazırlanır; başlangıç ve bitişi aynı yıldan seçin`; kutulardan biri boş → `Başlangıç ve bitiş tarihini yazın`. Bildirim ve kutunun yanındaki not var olan yoldan yazılır.
4. `glAccount` seçicisi etiketi "Hesap"; seçenekler `choices.glAccount`; Yevmiye'de başa `["", "Tüm Hesaplar"]` eklenir ve her açılışta "Tüm Hesaplar" gelir. Büyük Defter'de boş seçenek yok; ilk açılışta 100, sonra son seçim (`localStorage` `hof.rc.gl.v1`; listede kalmamış kod hatırlanmaz).
5. `rowMarks` içinde `ara` / `kalem` / `hesap` / `alt` geçen tablo SIK DÜZENE (`is-dense`) GEÇMEZ; yazısı öbür raporlarla aynı puntodadır. `item` / `invoice` taşıyan raporda bugünkü davranış aynen. `is-ara` ve `is-kalem` kalın; girinti "Kalem" sütununda CSS ile: `is-hesap` 18 px, `is-alt` 36 px.
6. `rowLinks` varsa tablonun sonuna başlıksız dar sütun (ekran okuyucu adı "Kaynak"): düğme `hof-mini hof-mini-text`, yazısı hedef `buyuk-defter` ise "Büyük Defter", öbürlerinde "Kayda Git"; `null` satırda düğme yok; toplam satırlarına boş hücre eklenir.
   Açma: fatura `HOF.invoices.openDoc(id)` · taksit `HOF.plans.open(id)` · cari `HOF.accounts.open(id)` · cek `HOF.cheques.open({ id })` · stok `HOF.stock.open(id)` · banka `HOF.bank.openEvent(id)` · kasa `HOF.workspace.openCash()` · buyuk-defter `open("buyuk-defter", { params: { preset: "", from, to, glAccount: hesap } })`.
   `preset: ""` ŞARTTIR: hatırlanan dönemin düğmesi yanık kalmasın. Bu açılış hatırlanan dönemi ve hesabı DEĞİŞTİRMEZ.
7. `dipnotlar` tablonun ve satır sayısı notunun altında, "Dipnotlar" başlığıyla numarasız liste. `uyari` not cümlelerinin üstünde kırmızı (`--do-danger`), `role="alert"`.
8. `agir: true` raporda istek süresi 120 sn (`HOF.api(yol, { timeoutMs: 120000 })`). Hata kodu `client-timeout` ise cümle: "Rapor 2 dakikada hazırlanamadı; hesap sürüyor. Biraz sonra Ön İzle'ye yeniden basın."
9. `agir: true` raporda RCC:662'nin kendiliğinden yenilemesi ÇALIŞMAZ; yerine süzgeç çubuğunun altında tek satır: "Kayıtlar değişti; yeni sayılar için Ön İzle'ye basın." Sonraki sonuçla kalkar; yinelenen olay ikinci satır açmaz.
9b. Kalkmış "oturum" sözü (inceleme bulgusu ux-13, yalnız yazı): RC:3162'deki rapor adı "Tablo Verisi (açık veri oturumu)" → "Tablo Verisi"; Tablo Raporları'nın "5 oturum birleşik" yazısı → "5 sayfa birleşik". Eski adı bekleyen test aranır (`açık veri oturumu`, `oturum birleşik`), beklentisi aynı commit'te değişir.
10. Boş sonuç: `fiscal` → "Bu dönemde deftere geçen kayıt yok. Başka bir dönem seçin."; `asOf` → "Bu tarihte deftere geçen kayıt yok. Başka bir tarih seçin." "Tüm Zamanları Göster" düğmesi bu ikisinde yok. Kataloğa `emptyHint` EKLENMEZ.
11. RCC:465'in "bu dönem arşivde" notu `gelir-tablosu` ve `bilanco`da ÇAĞRILMAZ (sütunlar arşivden okunur; not yanlış olurdu). Büyük Defter'de çağrılır.
12. Defter Türü sorusu: iki mali tablonun yanıtında `defterTuru.sor === true` ve arşiv görünümünde değilse sonuç çizildikten sonra bir kez `HOF.formModal`: başlık "Defter Türü"; cümle "Gelir Tablosu ve Bilanço'nun biçimi defter türüne göre değişir. Mali müşavirinizin tuttuğu defter türünü seçin. Emin değilseniz Vazgeç'e basın; sonra Fatura Ayarları › Firma Bilgisi'nden seçebilirsiniz."
    Seçenekler: Bilanço Esası (`balance`) · İşletme Hesabı Esası (`operating`) · Serbest Meslek Kazanç Defteri (`professional`); hiçbiri seçili gelmez: listenin başında boş "Seçin" seçeneği vardır (`HOF.formModal`'ın `select`i boş seçenek verilmezse ilkini seçer), seçmeden Kaydet "Defter türünü seçin." der ve istek gitmez. Kaydet → `PUT /api/workspace/invoices/settings` gövdesi yalnız `{ bookType }` → rapor yenilenir. Vazgeç → o tarayıcıda o şirket için yeniden sorulmaz (`hof.rc.booktype.v1`).

### 3.4 PDF ve Excel (report-files.mjs, report-pdf.mjs, xlsx-write.mjs)
1. `reportPdf` ve `reportXlsx` `rowMarks`'ı yalnız bu dört değerden biri geçiyorsa kullanır. `ara` ve `kalem` satırı KALIN; `hesap` ve `alt` satırında "Kalem" sütunu girintili. PDF: metnin x'i 8 / 16 punto kayar, sarma genişliği o kadar daralır, kalın satır kalın yazıyla sarılır. Excel: hücre STİLİYLE (`<alignment indent="1|2">`, kalın yazı, dolgusuz); metne boşluk EKLENMEZ.
2. `uyari`: PDF'te not cümlelerinin üstünde `#b3473a` kalın; Excel'de başlık bloğunda not satırlarından önce kalın.
3. `dipnotlar`: PDF'te son toplam satırından sonra 8 punto, tam genişlikte, sözcük sınırından sarılır; sığmayan yeni sayfaya geçer (sütun başlığı yinelenmez). Excel'de son toplam satırından sonra bir boş satır, sonra her dipnot A sütununda ayrı satır; süzgeç alanının dışında.
4. Hesap kodu için ayrı iş YOK: Excel'de "770.90" zaten metin, "120" sayı yazılır (Yevmiye'de bugün de böyle; `typedCell` denendi).
5. Bu alanlar yokken PDF ve Excel bayt bayt aynıdır.

### 3.5 Sütunlar, dönem, arşiv (FSR `columnsOf`, reports-mali.mjs)
1. Gelir Tablosu'nun Önceki Dönem'i: aynı gün ve ay, bir yıl önce. Bitiş ayın son günüyse önceki yılda da o ayın son günü (28.02.2029 → 29.02.2028). Başlangıç 29.02 ise 28.02 olur.
2. Bilanço'nun Önceki Dönem'i: seçilen günün yılından önceki yılın 31 Aralık'ı (aynı günün geçen yılı DEĞİL).
3. ARŞİV KURALI SÜTUN BAŞINA AYNIDIR — Cari Dönem için de geçerlidir: sütunun son günü ≤ `period.devirBase()` ise sütun arşivden okunur. Hangi arşiv: devredilmiş yılların içinde, kesim günü sütunun son gününe eşit ya da ondan sonra olan EN KÜÇÜK yıl (ilk devir 2026 için yapılmışsa 2025'in kayıtları 2026 arşivindedir). Devir tabanından sonraki sütun kendi dosyasından okunur.
4. `columnsOf(kind, columns)`: aynı kaynağa düşen sütunlar TEK işte; farklı kaynaklar aynı anda. Arşiv sütunu o arşiv örneğinin `context.financialStatements.compute(...)`'u ile; dosya doğrudan AÇILMAZ. Arşiv sonucu canlı dosyanın önbelleğine KONMAZ. `openArchive` FSR'ye `yıl => openArchive(bu şirket, yıl)` olarak verilir (002'nin raporu 001'in arşivini açamaz).
5. Önceki Dönem'in arşivi açılamazsa rapor düşmez: o sütunun bütün hücreleri BOŞ (0,00 değil) ve not: "Önceki Dönem gösterilemedi: 2026 arşivi açılamadı (<neden>). Cari Dönem etkilenmez." Neden = programın kendi hatasının cümlesi (sondaki noktası atılır), beklenmeyen hatada "beklenmeyen hata". Cari Dönem'in arşivi açılamazsa rapor 503 `mali-tablo-arsiv`:
   "Gelir Tablosu gösterilemedi: 2026 arşivi açılamadı (<neden>)." (Bilanço'da "Bilanço gösterilemedi: …").
6. FS: `incomeStatementOf({ …, live })` ve `balanceSheetOf({ …, checked })` isteğe bağlı hazır türetmeyi alır, verilmezse yol aynen. `incomeColumnsOf({ store, ledger, columns })` `ledger.build()`'i, `balanceColumnsOf` `ledger.check()`'i BİR kez kurup sütunlara verir. İki sütun tek okuma işleminde hesaplanır.

### 3.6 Kesin Değil nedenleri ve dipnotlar (tutar DEĞİŞMEZ)
`notFinalReasons`'a yeni nedenler (kod · başlık · açıklama · ayrıntı; var olan nedenlerin metni ve sırası değişmez):
1. `acilis-onay-bekliyor` · "Onay Bekleyen Açılış Kaydı" · "Açılış Olabilir listesinde onay bekleyen 3 kayıt var; karar verilene kadar tutarları Eşleştirilecek Açılış Bakiyeleri'nde (519) durur. Yönetim › Sistem › Açılış Olabilir Kayıtlar'dan karar verin." Yalnız Bilanço. Sayım: `opening_review = 'candidate'`, tarih ≤ tablo günü, carisi silinmemiş. `tamamlanmamis-acilis`ten sonra.
2. `siniflandirilmamis-tahsilat` · "Sınıflandırılmamış Tahsilat" · "Cariye bağlanmadan alınan tahsilatlar gelir yazılmadı, pasifte bekliyor." · "336.90: 300,00 TL". Yalnız Bilanço; koşul 336.90 bakiyesi ≠ 0. `eksi-bakiye`den sonra.
3. `onceki-yil-kdv` (var olan metin): beslenir, ayrıntı ay adları ("Kasım 2025"). Yalnız Bilanço. Tablo gününün yılından ÖNCEKİ yılların mahsupsuz ayları.
4. `kdv-mahsubu-guncel-degil` · "KDV Mahsubu Güncel Değil" · "Mahsuptan sonra bu aylara KDV'yi değiştiren kayıt girildi. Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresinde mahsubu geri alıp yeniden yapın." · her ay: "Mart 2026: Hesaplanan KDV 2.400,00 TL iken 2.600,00 TL" ve / veya "İndirilecek KDV … iken …". Yalnız Bilanço. `onceki-yil-kdv`den sonra.
   Koşul: `kdvMahsupSonrasiAylar` satırında bugünkü Hesaplanan ≠ fişteki YA DA bugünkü İndirilecek > fişteki. Yalnız azalış taşıyan satır (`azalis`) tek başına neden DEĞİLDİR.
5. Bilgi satırı `biten-ay-mahsupsuz` · "Biten Ay Mahsupsuz" · "KDV mahsubu yapılmamış ay: Temmuz 2026." — tablo gününün KENDİ yılı; `bilgi` listesine girer, Durum'u değiştirmez. Yalnız Bilanço.
   KDV olguları için kesim günü K = tablo günü ile DÜN'den küçüğü (içinde bulunulan ay "biten" sayılmaz). Çağrı FS'te DEĞİL: yeni `server/lib/financial-vat-facts.mjs` içindeki `vatFactsOf({ store, live, date, today })`; FSW ve FSR'nin yerinde yolu bunu `balanceSheetOf` / `balanceColumnsOf`'a `vatFacts: ({ live, date }) => …` işleviyle verir; verilmezse olgu denetlenmemiş sayılır. Var olan `/balance-sheet` ucu da verir.
6. Kural Değişikliği Farkı, KİLİTSİZ dosya (İKİ tabloda): kapsam yok ve tablo gününe kadar yazılmış, ters kaydedilmemiş fiş varsa (Gelir Tablosu'nda ayrıca fiş dönemin içindeyse) ayrıntı = fişin TERSİ (Gelir Tablosu'nda yalnız 6 / 7 ve 153 satırları). `ruleDiffRemainder`'a boş fark, `lock: ""`, `cover: ""` ve eşleme yılı için tablo günü verilir
   (gün verilmezse yıl 0 olur ve satırlar yerine yanlış "Fazla Düzeltme" çıkar). Açıklama: "Dönem Kilidi yokken Kural Farkı Düzeltme Fişi (Fiş 2026-000001) duruyor; tutarı tabloda fazladan sayılıyor. Fişi Yönetim › Sistem › Kural Farkı Düzeltme'den Ters Kaydedin."
7. Kural Değişikliği Farkı, ALT DEFTER (Gelir Tablosu): `ruleDiffRemainder(...).exact === false` ve ham satır yoksa ayrıntı = kapsamın tamamının ham farkından 6 / 7 ve 153 satırları (yıl · hesap · alt hesap). Açıklama: "Kilitli dönemin defteri güncel kuraldan farklı ve düzeltme fişi bu dönemin içinde; kalan fark alt defter hesapları yüzünden kesin hesaplanamıyor. Aşağıda farkın bu tablonun hesaplarına düşen kısmı var." Satır çıkmazsa neden de yok.
8. Dipnot 3 (kod `kasa-banka-gider`, tutar aynı): "Sınıflandırılmamış giderler (3.000,00 TL: Kasa ve Banka 'Diğer Gider' çıkışları, nedeni seçilmemiş ya da 'Diğer' olan Alacak Yaz kayıtları, türü belli olmayan gider faturaları) Genel Yönetim Giderleri'ne yazılmıştır; içinde demirbaş, ortak / sahip çekişi, müvekkil masraf avansı ya da borç ödemesi bulunabilir."

### 3.7 İki tablonun ortak biçimi (reports-mali.mjs)
1. Sütunlar "Hesap", "Kalem", "Önceki Dönem", "Cari Dönem"; türler `""`, `""`, `"money"`, `"money"`. Tutar YALNIZ `tl(kuruş / 100)` ile yazılır (eksi "-200,00 TL"). FS'in `tlText`'i uzun eksi işareti yazar ve Excel'de toplanamaz: yalnız neden cümlelerinde kalır. PDF ve Excel "TL", ekran "₺" gösterir; sayı aynıdır.
2. Alt başlık: Gelir Tablosu "Cari Dönem 01.01.2026 – 31.12.2026 · Önceki Dönem 01.01.2025 – 31.12.2025"; Bilanço "31.12.2026 Tarihli · Önceki Dönem 31.12.2025". Arşivden okunan sütunun tarihinden sonra " (2026 Arşivi)". Defter Türü Bilanço Esası değilse başına "Defter Türü: <Ad> — Bilgi Amaçlı · " (Seçilmedi'de "Defter Türü: Seçilmedi — Bilgi Amaçlı · ").
   `defterTuru.sor` = tür `unset` VE `canUser(user, "invoices.settings")`.
3. `notes` (tablonun üstünde): Cari Dönem'in her nedeni bir cümle — "Kesin Değil — <Başlık>: <açıklama> <ayrıntı>"; ayrıntı "; " ile, en çok 5, sonra "; ve 12 kayıt daha". Ardından Önceki Dönem tek satır: "Önceki Dönem de kesin değil: <başlıklar virgülle>." ("Bilgi Amaçlı" bu satırda SAYILMAZ; yalnız ondan ibaretse satır yazılmaz.) Ardından arşiv notu, en sonda bilgi satırları ("Bilgi — <Başlık>: <açıklama>").
4. Özet kutusu "Durum": neden yoksa "Kesin", varsa "Kesin Değil — 2 Neden" (yalnız Cari Dönem'in nedenleri; bilgi satırları sayılmaz).
5. `dipnotlar`: Cari Dönem'in `footnotes` metinleri sırasıyla; Gelir Tablosu'nda sonuna K kaleminin hazır açıklaması ("Program dönem kârı vergi karşılığı ayırmaz; Dönem Net Kârı vergi öncesidir.").
6. `footers` HER ZAMAN verilir (verilmezse kalem + hesap + alt hesap üç kez toplanır); ad Kalem sütununa yazılır, Hesap boştur. İki sütunda da madde yoksa satır dönmez.
7. Satırlar iki sütunun BİRLEŞİMİNDEN kurulur: yalnız bir sütunda tutarı olan hesap öbüründe 0,00 ile durur. Eşleme anahtarı hesap kodu + "tahmini" işareti (kesin 621 ile tahmini 621 ayrı satır).
8. Alt hesap adı `subNamesOf(store)`'dan. Tek alt satır, adı üst satırınkiyle aynıysa yazılmaz.
9. `rowLinks` yalnız `hesap` ve `alt` satırlarında ve yalnız Cari Dönem bu dosyadan okunduysa. Kodu ana hesap olan `alt` satırda düğme YOK (ana hesabın Büyük Defter'i alt satırdan başka sayı gösterir); düğme üst satırdadır. Hedef DEFTERDEKİ hesaptır: "632" satırının hedefi kaynağıdır (770). "340" satırında düğme yok; düğme altındaki kaynak satırındadır ve 120'yi açar; kaynağı birden çok ana hesapsa düğme yok. Tahmini ve hesaplanmış satırda düğme yok. Dönem: Gelir Tablosu'nda seçilen aralık, Bilanço'da yılın 1 Ocak'ı – seçilen gün.

### 3.8 Gelir Tablosu (`gelir-tablosu`, grup "Mali Tablolar", `params: ["range"]`, `preset: "thisYear"`, `presets: "fiscal"`, `agir: true`)
- Açıklama: "Seçilen dönemin gelir ve giderleri, Tek Düzen biçiminde; yanında önceki yılın aynı dönemi."
- Satırlar: `INCOME_ITEMS` sırasıyla 10 kalem (`kalem`; tutarı 0 olan da yazılır), altında hesaplar (`hesap`), altında alt hesaplar (`alt`); `SUBTOTALS` `sonra` yerinde (`ara`). "Dönem Net Kârı (Zararı)" gövdeye YAZILMAZ, `footers`'taki tek satırdır.
- Özet: Net Satışlar · Dönem Net Kârı (Zararı) · Durum. Sunucunun 400 `gelir-tablosu-tek-yil` ve `gelir-tablosu-aralik` yanıtları aynen.
### 3.9 Bilanço (`bilanco`, grup "Mali Tablolar", `params: ["range"]`, `preset: "today"`, `presets: "asOf"`, `agir: true`)
- Açıklama: "Seçilen günün sonundaki varlıklar ve kaynaklar, Tek Düzen biçiminde; yanında önceki yılın 31 Aralık'ı." Sunucu yalnız `to`'yu okur; boşsa bugün.
- Satırlar: "Aktif (Varlıklar)" (`ara`, tutarsız) → grup (`ara`) → kalem (`kalem`) → hesap → alt hesap; sonra "Pasif (Kaynaklar)". İki sütunda da 0 olan ve altında satırı kalmayan grup / kalem / hesap yazılmaz. Grup adı numarasız.
- Ters bakiyeden gelen satırın altında kaynağı: Hesap "120", Kalem "Alıcılar (Müşteri Carileri) — 3 Cari Alacak Bakiyeli" (ad hesap planındaki TAM addır; tek caride de "1 Cari" yazılır) (kaynak hesap pasifse "Borç Bakiyeli"; boyutu alt hesap olanda "2 Hesap …"; tek hesapta sayı yok). Hesaplanmış satırlarda (Dönem Net Kârı, kapanmamış geçmiş yıllar) Hesap boş; adı kalemininkiyle aynı olan satır yinelenmez.
- `footers`: "Aktif Toplamı", "Pasif Toplamı"; iki sütundan birinde fark varsa üçüncü satır "Aktif ile Pasif Arasındaki Fark" (fark = Aktif − Pasif; denkleştirme kaydı YOK). Özet: Aktif Toplamı · Pasif Toplamı · Durum.
- Fark varsa `uyari`: "Aktif ile Pasif eşit değil: Aktif Toplamı 51.900,00 TL, Pasif Toplamı 46.400,00 TL, fark 5.500,00 TL. Tabloyu kullanmadan önce Yönetim › Sistem › Mutabakat Testi'ni çalıştırın." (fark yalnız Önceki Dönem'deyse başına "Önceki Dönem'de ").

### 3.10 Üç eski raporda TOPLAM satırı (günlük iş incelemesinden; KURAL: "her raporda alt TOPLAM satırı", yönler birbirine EKLENMEZ — 2.4.3 UX24)
Bugün Çek / Senet Portföyü (`cek-portfoy`), Çek / Senet Hareketleri (`cek-hareketleri`) ve Stok Hareketleri (`stok-hareketleri`) karışık satırda TOPLAM göstermiyor (`footerUniform`). Portföy ve Stok Hareketleri'nde `footerUniform` yerine var olan `footerGroups` (RC:171 `footerRows`; örnek RC:2632) kullanılır, Net satırı YOK:
- Portföy: kolon "Yön", gruplar "TOPLAM Alınan" (`DIRECTIONS.in`) ve "TOPLAM Verilen" (`DIRECTIONS.out`).
- Çek / Senet Hareketleri: grup = (işlem adı, evrakın yönü). Etiket "TOPLAM " + işlem adı; aynı işlem adında iki yön BİRLİKTEYSE (bugün yalnız "Devir": devir alınan ve verilen açık evraka aynı olayı yazar, `S/lib/devir/apply.mjs:701`) satır yöne bölünür: "TOPLAM Devir (Alınan)" ve "TOPLAM Devir (Verilen)". Sıra = listede ilk göründüğü sıra. `footerGroups` tek kolona baktığı için yetmez: rapor kendi `footers` dizisini verir (RC:3402 bunu kabul eder), her grubun satırı `footerRow` ile kurulur, etiket "İşlem" kolonuna yazılır. Listede tek grup varsa bugünkü tek "TOPLAM"; yalnız Devir satırı olan ve iki yönü taşıyan dönemde iki satır.
- Stok Hareketleri: kolon "Hareket"; aynı kural (Açılış Stoku, Giriş, Çıkış, Satış İadesi, Alıştan İade). Miktar toplamı, o TOPLAM satırının KENDİ satırlarında birim tekse yazılır (bugünkü kural, grup başına).
Tek tür kalan süzgeçte bugünkü tek "TOPLAM" AYNEN. Ekran, PDF ve Excel aynı diziden yazar; başka raporun toplamına dokunulmaz.

## 4. DOKUNULMAZ
Tutar üreten satırlar (`incomeStatement`, `balanceSheet`, `estimatedCost`, `frozenPartOf`, `periodRuleDiff`) ve devrin çağrı yolu · server/routes/ledger.mjs, general-ledger.mjs, tax.mjs, server/lib/devir/* (yalnız okunur) · AL ve RD'nin gövdesi (iskeletten sonra `tablo-b`nin) · defter kuralının sürüm numarası · öbür raporların ekranı, PDF'i, Excel'i (3.10'daki üçü dışında) · package.json, ci.yml, kılavuz, CHANGELOG (ana oturum).

## 5. KABUL HÜCRELERİ
ŞİRKET "Örnek Ticaret" (Defter Türü Bilanço Esası, KDV %20, bugün 31.12.2026): 10.11.2025 Deniz Yapı'ya hizmet 4.000 + 800 · 01.01.2026 Kasa açılışı 20.000 · 10.02 mal alışı 100 × 100 = 10.000 + 2.000 · 05.03 Deniz Yapı'ya 60 × 200 = 12.000 + 2.400 · 20.03 bu satıştan 5 adet iade 1.000 + 200 · 10.04 kira faturası 2.000 + 400 ·
30.04 Kasa'dan maaş 3.000 (Diğer Gider) · 02.05 Kasa → Banka 5.000 · 15.05 kredi faizi 500 (bankadan) · 01.06 demirbaş 6.000 + 1.200 · 10.07 Çınar Ticaret'e hizmet 1.000 + 200 · 01.10 Çınar'ın 1.200'ü şüpheliye + 1.200 karşılık · 01.12 değersiz 1.200 · KDV mahsupları 2025-11, 2026-02, 03, 04, 06, 07. Tahsilat / ödeme yok. Kalan stok 45 × 100 = 4.500.
| # | Adım | Beklenen | Hangi yanlış kod hangi sayıyı verirdi |
|---|---|---|---|
| M1 | Gelir Tablosu, Bu Yıl, Cari Dönem | Brüt Satışlar 13.000 · İndirimler 1.000 · Net 12.000 · Maliyet 5.500 · Brüt Kâr 6.500 · Faaliyet Gid. 5.000 · Faaliyet Kârı 1.500 · Diğer Olağan Gider 1.200 · Finansman 500 · Olağan −200 · Dönem Net −200 | iade stoğa dönmezse net −700; demirbaş gider yazılırsa −6.200; faiz unutulursa 300 |
| M2 | Aynı rapor, Önceki Dönem | Brüt Satışlar ve Dönem Net 4.000; öbürleri 0,00; 632 / 660 / 654 satırları 0,00 ile durur | cari sütun yinelenirse 13.000; iki yıl birikirse 17.000 |
| M3 | 01.01–31.03.2026 | Net 11.000 · Maliyet 5.500 · Dönem Net 5.500; Önceki 0,00 | önceki sütun bütün 2025 ise 4.000 |
| M4 | Dört çeyrek | 5.500 · −5.500 · 1.000 · −1.200; toplam −200 | maliyet dönemlere bölünmezse Ç1 11.000 |
| M5 | Bilanço 31.12.2026 | Kasa 12.000 · Banka 4.500 · Alıcılar 18.000 · Stok 4.500 · Devreden KDV 1.400 · Demirbaş 6.000 = Aktif 46.400; Satıcılar 21.600 · Ödenecek Vergi 1.000 · 519 20.000 · Geçmiş Yıllar Kârları 4.000 · Dönem Net −200 = Pasif 46.400 | stok defterden alınırsa Aktif 51.900; önceki yıl kârı unutulursa Pasif 42.400 |
| M6 | Bilanço 30.06.2026 | Aktif = Pasif 46.600; Önceki (31.12.2025) 4.800 | önceki sütun 30.06.2025 ise 0 |
| M7 | M1 ve M5: ekran, PDF, Excel | aynı satırlar, aynı sayılar, aynı girinti (M1'de 770.90 satırı üçünde de 632'den içeride); Excel'de tutar SAYI, son satır −200 | girinti boşlukla yapılırsa üçünde de görünmez; `tlText` kullanılırsa −200 METİN olur, toplanamaz |
| M8 | 2026 devredilir; 2027 dosyasında Gelir Tablosu "Geçen Yıl", üç çıktı | Cari Dönem Net −200 (2026 Arşivi), Önceki 4.000 (2026 Arşivi) | canlı dosyadan 0 ve 0; 2025 arşivi aranırsa önceki boş |
| M9 | M8'de Bilanço "Geçen Yıl Sonu" | 46.400 = 46.400; Önceki 4.800 | canlı dosyadan 0 |
| M10 | 2027 dosyasında Gelir Tablosu 01.01–31.03.2027; Bilanço 31.01.2027 | Önceki Dönem Net 5.500; Önceki Aktif = Pasif 46.400 | canlı dosyadan 0 ve 0 |
| M11 | M10, arşiv dosyası rapor HİÇ istenmeden önce yerinden alınmış | rapor 200; Önceki sütun BOŞ, 3.5/5'in cümlesi; Cari sütun aynı. Aynı durumda "Geçen Yıl": 503 `mali-tablo-arsiv` | 0,00 yazılır ya da M10'un raporu düşer |
| M12 | Elle 01.12.2025–31.01.2026 | istek gitmez, 3.3/3'ün cümlesi; adresle 400 `gelir-tablosu-tek-yil` | istek gider, tablo gelir |
| M13 | 002'de 2026'da yalnız 500 nakit giriş; 001 ve 002 devredilmiş; 002'de Gelir Tablosu "Geçen Yıl" | Dönem Net 500, Önceki 0,00; 001'in sayıları görünmez | şirket karışırsa 300 |
| M14 | 2024 yılı (kayıt yok) | satır yok, ipucu; "Tüm Zamanları Göster" yok | 0,00'lık tablo |
| M15 | Muhasebe / izin verilmemiş Personel ve Avukat / Finans Raporları izni verilmiş Personel | 200 / listede yok ve 403 / 200 | — |
| M16 | Defter Türü Seçilmedi: yönetici ilk açılış → Vazgeç → yeniden açılış; izinli Personel | pencere bir kez; ikincide yok; Personel'de pencere yok, üç çıktının başlığında "Seçilmedi — Bilgi Amaçlı" | soru hiç yok ya da her açılışta |
| M17 | 2026-07 mahsubu geri alınır / 2025-11 mahsubu hiç yapılmaz | bilgi "Temmuz 2026", Durum "Kesin Değil" sayısı ARTMAZ, Aktif 46.600 / neden "Kasım 2025", Aktif 46.400; Gelir Tablosu iki durumda da M1 ve bu cümleler yok | neden hiç yazılmaz; Temmuz neden sayılır |
| M18 | Mart mahsubundan sonra 10.03 tarihli hizmet satışı 1.000 + 200 | Bilanço nedeni "Mart 2026: Hesaplanan KDV 2.400,00 TL iken 2.600,00 TL"; Gelir Tablosu'nda bu neden yok | bugünkü kod: neden yok |
| M19 | Kayıt tahsilatı 300; onay bekleyen bir açılış satırı | Bilanço'da iki neden ("336.90: 300,00 TL", "1 kayıt"); Aktif = Pasif; Gelir Tablosu'nda ikisi de yok | bugünkü kod: yok |
| M20 | Kilit 31.12.2025, fiş 01.01.2026 (300), sonra bir kural değişikliği daha (test kancası) | Gelir Tablosu 2026 "681: −300,00 TL"; Bilanço "255: 300,00 TL" ve "681: −300,00 TL" | zemin öncesi: Gelir Tablosu nedensiz |
| M21 | Kilitsiz dosya, etkin fiş (v2.5.1'in gerçek koduyla üretilmiş veri) | iki tabloda ayrıntı = fişin tersi + "Ters Kaydedin" cümlesi; Dönem Net değişmez | neden yok; yıl 0 kalırsa "Fazla Düzeltme" |
| M22 | M1'de 632 satırının "Büyük Defter" düğmesi | Büyük Defter 770, Dönem 5.000 / 0, "Bu Yıl" düğmesi yanık DEĞİL | hedef 632 olursa boş defter |
| M23 | 10 kullanıcı aynı anda M1; hesap sürerken şirket kapatılır | runner `started` 1; kapanıştan sonra `live` 0; dosya taşınabilir (Windows'ta CI) | `undo` yetersiz: canlı iş parçacığı kalır |
| M24 | M5 açıkken başka oturumdan Kasa hareketi | ekran yeniden hesaplanmaz, "Kayıtlar değişti…" satırı; Ön İzle'den sonra yeni sayı ve satır kalkar | her kayıtta 5-7 sn'lik iş |
| M25 | Bir banka hesaplı ve bir faturalı eski rapor (ör. Kasa Hareketleri, Ayrıntılı Cari Ekstre): PDF ve Excel, önce / sonra | bayt bayt aynı | altyapı değişikliği öbür raporlara sızar |
| M26 | Bilanço'da defter ↔ tablo farkı test kancasıyla üretilir (5.500) | üçüncü alt satır, kırmızı cümle üç çıktıda da | sessiz denkleştirme |
| M27 | Gelir Tablosu 01.02–28.02.2029 ve 29.02.2028–31.03.2028 | Önceki 01.02–29.02.2028; 28.02–31.03.2027 | 28.02.2028'de biter; ikincisi 400 |
| M28 | Portföy: alınan çek 1.250,40 ve senet 300,10, verilen çek 730,25 · yön Alınan süzülür | iki satır: "TOPLAM Alınan" 1.550,50, "TOPLAM Verilen" 730,25; 2.280,75 ve 820,25 YOK · tek "TOPLAM" 1.550,50 | hepsini toplayan 2.280,75; farkını alan 820,25 |
| M29 | Çek / Senet Hareketleri: iki çek alındı (1.250,40 ve 300,10), biri tahsil edildi (300,10) | alınma işleminin adıyla 1.550,50, tahsil işleminin adıyla 300,10; satır sayısı işlem adı kadar | — |
| M29b | Devredilmiş dosyanın yeni yılında aynı rapor, "Bu Yıl": devirle gelen alınan çek 1.250,40 ve verilen çek 730,25 | "TOPLAM Devir (Alınan)" 1.250,40 ve "TOPLAM Devir (Verilen)" 730,25; 1.980,65 YOK; ekran = PDF = Excel | yalnız işlem adına bakan kod "TOPLAM Devir" 1.980,65 |
| M30 | Stok Hareketleri: açılış 10 Adet × 12,35, giriş 4 × 13,00, çıkış 3 × 20,00, satış iadesi 1 × 20,00 (hepsi Adet) | "TOPLAM Açılış Stoku" 123,50, "TOPLAM Giriş" 52,00, "TOPLAM Çıkış" 60,00, "TOPLAM Satış İadesi" 20,00; Miktar 10 / 4 / 3 / 1. Sonra Kg'lık üründen 5 Kg × 10,00 giriş eklenir: yalnız "TOPLAM Giriş" satırının Miktar'ı boş kalır, tutarı 102,00 olur, öbür üç satır değişmez; ekran = PDF = Excel | girişe iadeyi katan 72,00 |

## 6. TESTLER
- YENİ: `test/mali-tablo-rapor-255.test.mjs` (M1-M7, M12-M14, M16-M19, M22, M26, M27) · `test/mali-tablo-arsiv-255.test.mjs` (M8-M11, M13) · `test/mali-tablo-is-parcacigi-255.test.mjs` (M23; kilit geri alınıp yeniden donunca önbellek yenilenir) · `test/rapor-cikti-esdegerlik-255.test.mjs` (M25) · `test/rapor-toplam-255.test.mjs` (M28–M30). M20-M21 var olan c6on testlerinin fikstürüyle yeni dosyaya. Kural ve fark kancaları (`__testLedgerRule`) iş parçacığına GEÇMEZ: M20, M21 ve M26 rapor ucundan değil, yerinde yoldan (`inline`) ya da veri tabanındaki gerçek fişle denenir. Yeni testler eski kodda kırmızı, nedeni okunur.
- BEKLENTİSİ DEĞİŞENLER: `test/banka-rapor-243.test.mjs` ve `test/rapor-230-iz5.test.mjs` (grup sırasına "Mali Tablolar"; ilkinde `presets` listesine iki yeni rapor; ikincisinin "Tüm Zamanlar" döngüsünde `gelir-tablosu` 400 `gelir-tablosu-tek-yil` beklenir — S208 = B) · `test/c6h-*` içinde dipnot 3'ün metnini ya da Bilanço ucunun neden listesini tam eşitlikle tutanlar (yalnız 3.6'nın eklediği kadar).
- 3.10'un komşuları (beklentisi değişebilir; bugün 'karışıkta TOPLAM yok' bekleyen satır yeni kurala çevrilir): `defter-243-ux24-toplam`, `defter-243-stok-acilis`, `rapor-220`, `raporlar-210-banka`, `raporlar-230-banka`, `banka-220-tahsile-ver-dogrulama`, `stopaj-tevkifat-iade-244`, `devir-ktapos2`, `is-akisi`, e2e/run.mjs.
- DAR LİSTE: `test/c6h-*.test.mjs`, `c6on-*`, `defter-turu-c4`, `cheques-overview`, `banka-rapor-243`, `rapor-230-iz5`, `raporlar-224`, `ekstre-ayrinti-245`, `ekstre-ayrinti-247`, `mobil-247`, `p4b-devirli-raporlar-253`, `devir-p5-ikinci-devir-253`, `msux-oturum-kilidi-253`, `hesap-plani-sinif-250` + kaynak tarayıcılar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci).

## 7. KOMŞULAR (4dc6c5185 ağacında koşuldu)
- `git grep -l "financial-statements\|incomeStatement\|balanceSheet(" -- test` → 19 dosya (12'si c6h-*). `git grep -ln "report-center.mjs\|hof-report-center\|report-files\|xlsx-write\|report-pdf" -- test` → 71 dosya. `git grep -n "catalog.reports" -- test` → bütün raporları gezen testler: cheques-overview, rapor-230-iz5, test/guvenilirlik/m30-olgular.mjs, e2e/run.mjs:838 (sayıyı sunucudan okur).
- `git grep -ln "kdvMahsupsuzAylar\|kdvMahsupSonrasiAylar" -- server test` → plan-reader, preflight, vat-carry, tax + dört test. Para çekirdeğine yazım yok; mutabakat ve güvenilirlik testleri birleşimde ana oturumca.
- Muhasebe sürücüsü (test/bagimsiz/muhasebe-surucu) yeni Bilanço nedenlerini görür; eşlemesini ana oturum günceller.

## 8. KILAVUZ (ana oturum yazar)
"Gelir Tablosu ve Bilanço: Raporlar › Tüm Raporlar › Mali Tablolar. Dönemi (Bilanço'da tarihi) seçin; yanında önceki yıl görünür." · "Tablonun üstünde 'Kesin Değil' yazıyorsa altındaki nedenleri giderin; tutarlar kayıtlarınızdan gelir, neden tutarı değiştirmez." Görüntüsü değişen ekran: Raporlar › Tüm Raporlar listesi.

## 9. BİLİNEN SINIRLAR
1 milyon satırda ilk açılış yaklaşık yarım – bir dakika sürebilir (2.5.0'dan beri bilinen; 120 sn'yi aşarsa 3.3/8'in cümlesi) · Kasa hareketi, PDF alma dahil her yazım önbelleği düşürür: ekran → PDF hızlı, PDF'ten sonraki Excel yeniden hesaplanır · Eksi tutar parantezle değil "-" ile yazılır, 0 tutarlı kalem gösterilir (MSUGT'nin önerdiği görünüm ileride) ·
Tablo yasal mali tablo değildir (dipnot 1); satışa sunmadan önce gerçek mali müşavir incelemesi önerilir.

## 10. DOSYA ALANI
YENİ: gl-names.mjs, financial-vat-facts.mjs (server/lib), reports-mali.mjs (server/routes); iskelet hâliyle AL ve RD. DEĞİŞEN: FS (3.5/6, 3.6) · FSR, FSW (3.2, 3.5) · app.mjs (:747-749, :1694 çevresi) · RC (3.1; GROUP_ORDER, REPORTS'a iki ekleme, yevmiye tanımı, queryOf, run, katalog, ön izleme ucu) · report-files.mjs, report-pdf.mjs, xlsx-write.mjs (3.4) · RCC, hof-ui.css (3.3).
Birleşme sırası: RC'de `tablo-m` → go-sunucu → fatura-1; hof-ui.css'te `tablo-m` → go-ekran → kucuk-e; FS'te zemin → `tablo-m`. `tablo-b` bu dosyaların HİÇBİRİNE girmez.

## 11. HIZ (100 bin satır, ana oturum ölçer; önce / sonra aynı kopya)
Gelir Tablosu (iki sütun) ≤ 5 sn, Bilanço (iki sütun) ≤ 7 sn; "kilit 31.12 + düzeltme fişi 01.01" verisinde de; araya yazım girmeden ikinci açılış önbellekten (< 0,2 sn); hesap sürerken öbür istek en çok 50 ms bekler. Aşarsa sayıyla rapor edilir, yeni yöntem uydurulmaz.

## 12. SIRA
1. İskelet commit'i (3.1; dört yeni dosya, RC bağlantıları, iş türleri; dar testler yeşil) → yedek dalı → "iskelet hazır" bildirimi (zemini beklemez). 2. 3.2 (iş parçacığı, kapanış) ve 3.4 (PDF / Excel) + eşdeğerlik testi. 3. 3.3 (istemci). 4. 3.10 (üç raporda TOPLAM). 5. Zemin girince 3.5-3.9 + testler. 6. Dar liste, rapor. Her adım ayrı commit ve yedek dalı.
