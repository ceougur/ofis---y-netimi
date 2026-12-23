# `tablo` paketi — tasarım notu (2.5.5): Gelir Tablosu, Bilanço, Büyük Defter, Yevmiye'de hesap süzgeci, Ç6-ÖN taşınması
Kod: son aday 2ea74165c (`ana-yk/aday-254`). Kısaltma: FS = server/lib/financial-statements.mjs · FSR = server/routes/financial-statements.mjs · FSW = server/lib/financial-statements-worker.mjs ·
RC = server/routes/report-center.mjs · RCC = client/assets/hof-report-center.js · LED = server/routes/ledger.mjs · GL = server/lib/general-ledger.mjs. "Karar" = kullanıcı kararı ya da onaylı plan metni.

## 1. Bugünkü durum
- HESAP VAR, EKRAN YOK: `incomeStatementOf` FS:465, `balanceSheetOf` FS:899, uçlar FSR (income-statement, balance-sheet, stock-valuation; yetki `overview.view`). İstemcide bu uçları çağıran yer
  yok (`git grep financial-statements -- client` boş). Devir kapanış fişleri aynı işlevleri çağırır (server/lib/devir/plan.mjs:17, 119, 132, 160) → TUTAR ÜRETEN SATIRLARA DOKUNULMAZ.
- EKRAN = PDF = EXCEL ZATEN TEK YOLDAN: Rapor Merkezi `run()` (RC:3390-3407) tek veri üretir; ön izleme (ilk 200 satır, RC:47, 3441), PDF (RC:3457) ve Excel (RC:3468) aynı `run`'dan. `build` await edilir
  (RC:3398) → başka iş parçacığının sonucu beklenebilir. `notes` (RC:3405) üç çıktıda da tablonun ÜSTÜNDE yazılır (RCC `notes`, report-files.mjs). `rowMarks` yalnız ekranda; PDF ve Excel onu almaz.
- ANA DEFTER GRUBU: Hesap Planı Mizanı (RC:792, yalnız ana hesap), Yevmiye Defteri (RC:812; süzgeç yalnız dönem; hesap sütununda alt hesap varsa alt hesap, yoksa ana hesap). Büyük Defter için uç da ekran da
  yok. Bu iki rapor ana iş parçacığında koşar (worker bayrağı yok).
- `queryOf` (RC:3375) yalnız listedeki süzgeçleri geçirir; listede olmayan SESSİZCE düşer (Bulgu 4).
- İSTEMCİ SÜRESİ 30 sn (hof-core.js:592 `timeoutMs = 30000`); aşılırsa "Sunucu zamanında yanıt vermedi." İstek başına değiştirilebilir. Mali tablo iş parçacığının sınırı 10 dk (FSR `runFinancialWorker`).
- KAPANIŞ AÇIĞI: `runFinancialWorker` açtığı iş parçacığını hiçbir yere kaydetmez; app.mjs'te yalnız rota kaydı var (app.mjs:749), kapanışta beklenmez. Rapor iş parçacığında aynı açık H1 / H2 ile kapatılmıştı
  (server/lib/report-runner.mjs başlığı: Windows'ta geri yükleme EBUSY). Uç bugün ekransız olduğu için görünmüyor; ekran açılınca kullanıcının yoluna girer. Aynı anda kaç iş parçacığı sınırı da yok.
- DEVİR: K yalnız 31.12 olabilir (devir/plan.mjs:58). Yeni yılın dosyasında açılışlar K+1 tarihli; önceki yıl arşiv dosyasındadır, `?hofArchive=<yıl>` ile aynı uçlar arşivde çalışır
  (test/devir-p5-ikinci-devir-253.test.mjs:266-268). Rapor Merkezi'nde "bu dönem arşivde" notu hazır (RCC `HOF.devirArsiv?.not`).
- KARAR ZATEN VERİLMİŞ (docs/erp/MUHASEBE-CEKIRDEGI-PLANI.md §7): grup adı "Mali Tablolar"; dönemler aylık / çeyrek / yıllık / özel; Bilanço "önceki dönem SONUYLA karşılaştırmalı"; Büyük Defter'de
  dönem başı devir + kümülatif bakiye + "Kayda Git"; "Yetki: Ana Defter raporlarıyla aynı (Muhasebe görür)". İki yıla taşan aralık reddedilir (S208 = B).
- DENENDİ (`ornek-yil.mjs`, çıktı `yil.txt`, çıkış 0): §6'nın küçük şirketi programın kendi API'siyle kuruldu; elle hesaplanan Gelir Tablosu, Bilanço ve Mizan sayıları bugünkü kodla birebir çıktı.
  Yani bu pakette HESAP yazılmaz; iş biçimlendirme, iki sütun, eksik nedenler ve Büyük Defter'dir.

### 1.1 Hazır iş (Ç6-ÖN) hâlâ gerekli mi? EVET — "yalnız 2.5.1 verisinde" cümlesi YANLIŞ
- BILANCO.md §3.2, durumun 2.5.2'den sonra oluşamayacağını söylüyor. Koşul aslında "kapsam dönemin yılından önce bitiyor, etkin fiş dönemin içinde"dir (FS:471-489'un `else` kolu). Kilit 31.12.2025 iken fiş
  zaten 01.01.2026 tarihiyle yazılır (LED `correctionView`: kilit + 1 gün) → yıl sonu kilitlenen SIRADAN dosyada koşul kendiliğinden kurulur.
- DENENDİ (aynı betik, `kural` kipi; `kural-aday.txt` / `kural-dal.txt`, ikisi de çıkış 0): kilit 31.12.2025 + fiş 01.01.2026 + ardından bir kural değişikliği daha (test kancası). Bilanço "255: 300,00 TL" ve
  "681: −300,00 TL" nedenini yazıyor; Gelir Tablosu 2026 adayda nedensiz, dalın koduyla "681: −300,00 TL". Tutarlar iki kodda aynı. Kural değişmedikçe (KALAN = 0) iki kodda da neden yok.
- SONUCU: BM-C6ON-1 (1) hız sapmasını "seyrek 2.5.1 durumu" diye kabul etmişti. Dalın kodu KALAN = 0 iken de bütün donmuş dönemin toplamını okur; yıl sonu kilitli + düzeltme fişli dosyada o yılın her ilk açılışı
  uzar (ajanın ölçümü ×1,36-1,42, ~2,4 → ~3,2-3,8 sn, 100 bin satır; bu durumda ayrıca ÖLÇÜLMEDİ). Saniye düzeyinde ama bütçeyi az aşıyor → baş mimar yeniden bakar (§11 BM-1).

### 1.2 Kuru birleşim (`git merge-tree --write-tree 575ebee66 2ea74165c`; çıktı `merge-tree.txt`, çıkış 1 = çakışma var)
| Dosya | Durum | Çözüm |
|---|---|---|
| server/lib/financial-statements.mjs | TEMİZ (taban 04cd95816'dan beri adayda değişmemiş; dalın +13 / −1'i aynen girer) | — |
| muhasebe-surucu/{program.mjs, karsilastir.py} | kendiliğinden birleşti | metin birleşti diye doğru sayılmaz: sürücü yeniden koşulur |
| muhasebe-surucu/gerileme.py | ÇAKIŞMA (1 yer, satır 15) | adayın satırları (`--sirali`, `zamanlama`, yeni KIMLIK deseni) + dalın yalnız `ATLA \|= {"mali", "urun_kimlik", "defter_turu", "kalemsiz_iade"}` satırı |
| muhasebe-surucu/siniflama.json | ÇAKIŞMA (1 yer, satır 71) | adayın 168 satırı + dalın 7 `…-C6ON-…` satırı. Dalın tarafındaki 4 `U-KLDK2` / `U-K31` satırı GERİ GELMEZ (adayda bilerek kalkmış) |
| test/c6h-tek-okuma.test.mjs | dalda yaması ayrı dosya (`c6on-oneri-c6h-tek-okuma.patch`); `git apply --check` temiz (çıkış 0) | birleşimde uygulanır (BM-C6ON-1 (6)) |
| yeni: mali_karsilastir.py, c6on-bulgu1, c6on-surum-sinif, c6on-veri251 | çakışmasız | c6on-bulgu1'in başlığındaki "yalnız 2.5.1 verisi" cümlesi düzeltilir; §6 K19 kalıcı teste eklenir |
Yeniden koşulacak: c6on-bulgu1, c6on-surum-sinif (v2.5.1 etiketi ister), test/c6h-*.test.mjs, `npm run test:kahin-defter`, muhasebe sürücüsü iki TZ (SINIFLANMADI 0), ders 58'in beş kaynak tarayıcısı.

## 2. Çözüm
### 2.1 Yer ve ortak biçim — yeni pencere YOK, üçü de Rapor Merkezi raporu
Raporlar › Tüm Raporlar. Yeni grup "Mali Tablolar" (Ana Defter'in hemen önünde): "Gelir Tablosu", "Bilanço". "Ana Defter" grubuna "Büyük Defter" (Yevmiye'nin altına). Böylece arama, dönem hafızası, PDF, Excel, başlık
bloğu, denetim izi ve arşiv notu hazır gelir. `run()` yanıtına yalnız DOLUYSA dönen üç alan eklenir (öbür raporların yanıtı bayt bayt aynı kalır):
- `dipnotlar: string[]` — TABLONUN ALTINDA (ekranda tablo notunun altında, PDF'te son satırdan sonra, Excel'de TOPLAM'dan sonra bir boş satır arayla). `notes` üstte kalır ve yalnız "Kesin Değil" için kullanılır: 5-6
  uzun dipnot üstte dursa 1366×768'de tablo ekranın altına iner.
- `rowMarks` yeni adları `kalem` ve `ara` → PDF ve Excel'de de KALIN (bugün PDF / Excel bu alanı almıyor). Var olan `item` / `invoice` adlarında çıktı değişmez. Girinti: hesap 3, alt hesap 6 boşluk (Grup Bazında
  Tahsilat'taki gibi metnin içinde; üç çıktıda aynı).
- `rowLinks: (null | { tur, id, … })[]` — yalnız ön izleme yanıtında, gösterilen satırlar için; ekranda son sütunda küçük düğme. PDF / Excel'e girmez.
İş parçacığı: üç rapor da FSR `compute` üzerinden (önbellek hazır: ekranı açan PDF'i beklemez).

### 2.2 Gelir Tablosu (`gelir-tablosu`; params `["range"]`, preset `thisYear`, presets `"fiscal"`)
- Açıklama: "Seçilen dönemin gelir ve giderleri, Tek Düzen biçiminde; yanında önceki yılın aynı dönemi."
- Dönem düğmeleri: Bu Ay · Geçen Ay · Bu Çeyrek · Geçen Çeyrek · Bu Yıl · Geçen Yıl. "Tüm Zamanlar" YOK (iki yıla taşar). Elle iki yıla taşan aralıkta Ön İzle isteği göndermez: "Gelir Tablosu tek mali yıl içinde
  hazırlanır; başlangıç ve bitişi aynı yıldan seçin" (var olan `typedRange` geçersiz yolu). Sunucu 400'ü (`gelir-tablosu-tek-yil`) aynen durur.
- Sütunlar: Hesap · Kalem · Önceki Dönem · Cari Dönem. Alt başlık: "Cari Dönem 01.01.2026 – 31.12.2026 · Önceki Dönem 01.01.2025 – 31.12.2025".
- Önceki dönem = aynı gün ve ay, bir yıl önce; bitiş ayın son günüyse önceki yılda da ayın son günü (28.02.2029 → 29.02.2028).
- Satırlar: INCOME_ITEMS sırası (10 kalem; tutarı 0 olan kalem de yazılır), altında iki sütunun BİRLEŞİMİNDEKİ hesaplar, altında alt hesaplar (tek kaynaklı ve adı hesabınkiyle aynı olan alt satır yinelenmez).
  Ara toplamlar SUBTOTALS'ın `sonra` yerinde. Satır anahtarı hesap + "tahmini" işareti: bir sütunda kesin 621, öbüründe tahmin varsa İKİ satır (kesin tutar "Tahmini" adıyla görünmez).
- Son satır `footers` ile "Dönem Net Kârı (Zararı)" (TOPLAM satırı kuralı; altta sabit). Gövdede ikinci kez yazılmaz. Otomatik toplam hesaplanmaz.
- Özet kutuları: Net Satışlar · Dönem Net Kârı (Zararı) · Durum ("Kesin" / "Kesin Değil — 2 Neden").
- Boş dönem: iki sütunda da madde yoksa satır dönmez, ipucu: "Bu dönemde deftere geçen kayıt yok. Başka bir dönem seçin." (`emptyHint`; hazır "Tüm Zamanları Göster" düğmesi bu raporda çıkmamalı). Yalnız cari
  dönem boşsa tablo 0,00 ile gösterilir.

### 2.3 Bilanço (`bilanco`; params `["range"]`, preset `asOfToday`, presets `"asOf"`)
- Tek tarih kutusu "Tarih" (Başlangıç gizli; istemci from = to = tarih gönderir, sunucu `to`'yu okur → yeni süzgeç adı gerekmez, dönem hafızası ve arşiv notu aynen çalışır). Düğmeler: Bugün · Geçen Ay Sonu ·
  Geçen Yıl Sonu. "İlk açılış Bu Yıl" kuralının karşılığı Bugün'dür (yılın başından bugüne).
- Sütunlar: Hesap · Kalem · Önceki Dönem · Cari Dönem; önceki dönem = önceki yılın 31 Aralık'ı (plan §7), aynı günün geçen yılı DEĞİL.
- Satırlar: "Aktif (Varlıklar)" → grup → kalem → hesap → alt hesap; sonra "Pasif (Kaynaklar)". Tutarı iki sütunda da 0 olan kalem yazılmaz. Ters bakiyeden gelen satırın altında kaynağı: "120 Alıcılar — 3 Cari
  Alacak Bakiyeli". 102.NN / 108.NN adı banka ve POS adından (bugün boş: `PLAN_SUBS[hesap] || ""`; adlar server/lib/bank/accounts.mjs:1356-1365'teki gibi iki küçük sorguyla).
- `footers`: "Aktif Toplamı", "Pasif Toplamı"; fark varsa üçüncü satır "Aktif ile Pasif Arasındaki Fark" (denkleştirme YOK).

### 2.4 "Kesin Değil" (iki tablo)
- `notes`: her neden bir cümle — "Kesin Değil — <Başlık>: <açıklama> <ayrıntı>". Ayrıntı en çok 5 satır, sonra "ve 12 kayıt daha". Bilgi satırı ("Kural Farkı Düzeltildi …") en sonda. Önceki dönemin nedenleri tek
  satır: "Önceki Dönem de kesin değil: Satışların Maliyeti Tahminidir, Eksi Stok."
- EKSİK NEDENLER (hepsi FS `notFinalReasons`'a yeni olgu; hiçbir tutar değişmez):
  | Neden | Koşul | Kaynak |
  |---|---|---|
  | Onay Bekleyen Açılış Kaydı (P-1) | t'ye kadar `opening_review = 'candidate'` satırı var | ledger-opening.mjs:296'daki sayım sorgusu, tarih süzgeciyle |
  | Sınıflandırılmamış Tahsilat (P-2) | 336.90 bakiyesi ≠ 0 | Bilanço'nun kendi hücreleri |
  | KDV Mahsubu Güncel Değil (P-3) | etkin mahsup var, bugünkü kayıt artmış | tax.mjs:280-286'nın tanımı; kopyalanmaz, saf işleve çıkarılır |
  | Önceki Yıl KDV Mahsubu Yapılmamış / Biten Ay Mahsupsuz (B-e) | KDV hareketi olan, mahsupsuz, bitmiş ay | devir ön denetiminin `kdvMahsupsuzAylar`'ı (plan-reader.mjs:807); toplayıcıda `vatMonths` hazır, besleyen yok |
  | Kural Değişikliği Farkı, kilitsiz (S-C6ON-1 = A) | kapsam yok, etkin fiş var | Yönetim'in kilitsiz planı (fişin tamamı ters); ek cümle: "Fişi Yönetim › Sistem › Kural Farkı Düzeltme'den Ters Kaydedin." |
  | Kural Değişikliği Farkı, alt defter (BM-C6ON-1 (2)) | `ruleDiffRemainder().exact === false` ve ham satır boş | ham farkın 6 / 7 ve 153 satırları |
  "Biten Ay Mahsupsuz" cari yıl için BİLGİ satırıdır (B-e "uyarı"), "Durum"u Kesin Değil yapmaz; önceki yılınki nedendir.
- DİPNOT 3'ÜN CÜMLESİ YANLIŞ KALIR: tutarı bütün 770.90'dır, cümle yalnız "Kasa ve banka 'Diğer Gider' çıkışları" der. Bugün Alacak Yaz da 770.90'a düşüyor (GL:55 `creditWrite`), S-MMI-4 = A ile türü tanınmayan gider
  faturası da düşecek. Öneri (tutar aynı, yalnız metin; kural kitabı §7.5 (3) birlikte): "Sınıflandırılmamış giderler (… TL: Kasa ve Banka 'Diğer Gider' çıkışları, carilere Alacak Yaz, türü belli olmayan gider
  faturaları) Genel Yönetim Giderleri'ne yazılmıştır; içinde demirbaş, ortak / sahip çekişi, müvekkil masraf avansı ya da borç ödemesi bulunabilir."

### 2.5 Önceki dönem nereden okunur
- Aynı dosyada: TEK iş (`kind: "income-pair"` / `"balance-pair"`), canlı türetme BİR kez kurulup iki hesaba verilir (`incomeStatementOf` / `balanceSheetOf` isteğe bağlı `live` / `checked` alır; verilmezse yol aynen). İki
  ayrı istek yapılırsa süre ikiye katlanır.
- Devredilmiş yıla düşüyorsa (`period.devirBase()` ≥ önceki dönemin sonu): `openArchive(şirket, yıl)` → arşiv örneğinin `context.financialStatements.compute(…)`'u. Dosya doğrudan AÇILMAZ: 2.5.5'in göçünden sonra arşiv eski
  şemadadır, göçü ve bütünlük denetimini yalnız `openArchive` yapar (app.mjs:942). Arşivin içinden bakılınca da aynı kural bir önceki arşivi bulur.
- Arşiv açılamazsa rapor DÜŞMEZ: sütun boş kalır, not: "Önceki Dönem gösterilemedi: 2026 arşivi açılamadı (<neden>). Cari Dönem etkilenmez." (0,00 yazılmaz — ders 4.) Arşivi olmayan, kayıtsız önceki yıl 0,00'dır.

### 2.6 Büyük Defter (`buyuk-defter`; params `["range", "glAccount", "account"]`, preset `thisYear`)
- Açıklama: "Bir hesabın devreden bakiyesi, dönem hareketleri ve her satırdan sonraki bakiyesi." Hesap seçimi zorunlu; ilk açılışta 100, sonra son seçim hatırlanır. Seçenekler katalog yanıtından: planın ana hesapları
  ("120 Alıcılar"), altlarında alt hesaplar ("102.01 Örnek Bank · Ana Hesap", "770.90 Sınıflandırılmamış"); bakiye DÖNMEZ. Ana hesap seçilince bütün alt hesapları kapsar.
- Cari süzgeci yalnız 120, 127, 128, 320, 336'da etkili (satırın `party`'si; 127'de kart → cari). Başka hesapta cari seçiliyse 400: "Cari süzgeci yalnız cari hesaplarında (120, 127, 128, 320, 336) kullanılır."
- Sütunlar: Tarih · İşlem · Açıklama · Hesap · Cari · Borç · Alacak · Bakiye · Yön. İlk satır "Devreden". `footers`: "Dönem Toplamı" (borç, alacak) ve "Dönem Sonu Bakiyesi". Yürüyen bakiye sunucuda, kuruş tamsayıyla.
- Devreden donmuş dönemde TEK SQL toplamı (`ledger_snapshots`, tarih < başlangıç, hesap [alt, cari]); satırlar `ledger.book({ from, to })` süzülerek. Bütün donmuş geçmiş madde madde okunmaz (bugünkü payı 1,75-1,92 sn).
  Tanım Hesap Planı Mizanı'yla aynı → borç, alacak, devir, bakiye Mizan satırına eşit. Devredilmemiş dosyada gelir / gider hesapları önceki yılı "Devreden"de gösterir (600: 4.000,00 A); Mizan da böyle.
- Kayda Git (madde kimliğinin önekinden; ilk 200 satır için tablo başına TEK toplu sorgu): invoice → fatura kartı · plan / plan-entry / plan-close → taksit kartı · account → cari kartı · cheque… → Çek / Senet · stock… →
  ürün kartı · bank / pos-commission → İşlem Kartı (`HOF.bank.openEvent`) · cash / transfer → Kasa. voucher / vat-offset / doubtful / payment → düğme yok. Kullanıcının görme yetkisi yoksa düğme yok.
- Sayfalama: Rapor Merkezi'nin kuralı (ekranda ilk 200, tamamı PDF / Excel'de; not hazır). Yeni sayfalama yazılmaz.
- Mali tablo satırındaki düğme "Büyük Defter": aynı hesap ve dönemle açar (`HOF.reportCenter.open("buyuk-defter", { params })`, hazır yol). Önceki sütun arşivdense düğme yalnız cari dönem içindir.

### 2.7 Yevmiye Defteri'nde hesap süzgeci
params'a `glAccount` ("Tüm Hesaplar" varsayılan). O hesabın geçtiği MADDELER BÜTÜN satırlarıyla gösterilir (maddenin iki tarafı görünsün; tek taraf Büyük Defter'in işi). Süzgeç boşken çıktı bayt bayt bugünkü.

### 2.8 Büyük dosya, kapanış
- Üç raporda istemci süresi 120 sn. Dolarsa: "Rapor 2 dakikada hazırlanamadı; hesap sürüyor. Biraz sonra Ön İzle'ye yeniden basın." FSR'de süren aynı iş paylaşılır (anahtar → söz): ikinci basış yeni hesap başlatmaz.
- `runFinancialWorker` yerine var olan `createReportRunner({ entry: <FSW> })` (aynı anda en çok 2, kapanışta GERÇEKTEN bitmesini bekler, 503 cümleleri hazır); app.mjs'te `undo.push(() => …close())`. FSW'nin hata yanıtına
  `http` / `extra` alanı eklenir (runner bu biçimi okur). Dosyayı kapatan geri yükleme / sıfırlama Windows'ta böylece EBUSY almaz (ders 48).

### 2.9 Yetki
Karar var (plan §7): Ana Defter raporlarıyla aynı, `overview.view` = Yönetici + Muhasebe (permissions.mjs:82). Personel ve Avukat raporu listede görmez, adresle 403 alır. Ek izin yok, soru yok.
## 3. Dosya tablosu (Ö / M / B = §10'daki parçalar; her dosyaya TEK parça yazar)
| Dosya | Ne değişir | Parça | Başka pakette |
|---|---|---|---|
| server/routes/reports-mali.mjs (YENİ) | Gelir Tablosu ve Bilanço rapor tanımı: veri → satır, `rowMarks`, `footers`, `notes`, `dipnotlar`, özet; önceki dönem hesabı | M | — |
| server/lib/financial-statements.mjs | Ç6-ÖN (hazır); `live` / `checked` parametresi; `incomePairOf`, `balancePairOf`; §2.4'ün eksik nedenleri; dipnot 3 | M | `fatura` dipnot / 129-191 için dokunursa SIRAYLA — yazarı M'dir |
| server/lib/vat-stale.mjs (YENİ, saf) | P-3 tanımı; tax.mjs ve FS aynı işlevi okur | M | tax.mjs'teki tek çağrı satırı `fatura` ile ÇAKIŞIR → o satırı `fatura` birleştikten sonra ana oturum değiştirir |
| server/lib/account-ledger.mjs (YENİ) | `accountLedgerOf({ store, ledger, account, sub, party, from, to })` → devreden, satırlar, toplamlar (kuruş) | B | — |
| server/routes/reports-defter.mjs (YENİ) | Büyük Defter rapor tanımı, hesap seçenekleri, Kayda Git hedefleri, yevmiye süzgeci işlevi | B | — |
| server/routes/report-center.mjs | grup adı, iki yeni dosyanın bağlanması, `queryOf`'a `glAccount`, `run` ve ön izlemeye üç alan, katalog `choices.glAccount`, yevmiye params'ı | Ö | `fatura` / `go` / `para` rapor satırı değiştirebilir (ayrı bölümler) |
| financial-statements-worker.mjs, routes/financial-statements.mjs | iş türleri `income-pair`, `balance-pair`, `account-ledger`; süren iş paylaşımı; runner; yanıt biçimi | Ö | — |
| server/app.mjs | FSR'ye `openArchive`, kapanış `undo` satırı; report-center'a `financialStatements` | Ö | küçük, çakışma beklenmez |
| report-files.mjs, report-pdf.mjs, xlsx-write.mjs | `dipnotlar`; `kalem` / `ara` satırı kalın | Ö | — |
| hof-report-center.js, hof-ui.css | iki dönem düğmesi takımı, tek tarih kutusu, hesap seçici, satır düğmesi, dipnot bloğu, 120 sn, ipucu | Ö | — |
| test/bagimsiz/muhasebe-surucu/* | §1.2 | ana oturum | `fatura` kâhin sürücüsüne dokunursa ÖNCE §1.2 birleşir |
| routes/ledger.mjs, general-ledger.mjs | DOKUNULMAZ (`fatura` ve `go` yazar) | — | `fatura`, `go` |
| docs/kilavuz + PDF | "Gelir Tablosu ve Bilanço Alma", "Bir Hesabın Hareketlerini Görme" (birer hap bilgi) | ana oturum, adayda (ders 42) | bütün paketler |

## 4. Veri
- YENİ SÜTUN / TABLO / GÖÇ: YOK. Yazım yok; üç rapor da salt okur. Son hesap ve son dönem tarayıcıda (var olan `hof.rc.range.v1` deseni).
- 2.5.3 / 2.5.4 verisi: aynen okunur. Kilitli dönem donmuş defterden (sayılar kural değişse de aynı), açık dönem canlı.
- Yıl Sonu Devri: §2.5. Kapanmış yılın Gelir Tablosu kapanış fişlerini saymaz (FS `CLOSING_CLASS`), Bilanço sayar. Devri Yenile: arşiv dosyası değişir → arşiv örneği yeniden açılır, önbelleği örnekle gider. Devri Geri
  Al: önceki dönem yine aynı dosyadan. Canlı dosyanın önbellek anahtarı arşivin değişimini GÖRMEZ → arşivden gelen sütun canlı önbelleğe KONMAZ, arşiv örneğinin kendi önbelleğinden okunur.
- Yedekten dönüş: şirket örneği kapanıp açılır (önbellek boş). Silinenler: silinen kaydın maddesi yoktur; geri yüklenince döner. Dönem Kilidi: rapor kilidi değiştirmez. İki şirket: veri dosyası ayrı, istek pencerenin
  şirketine gider; `openArchive` şirket nesnesiyle çağrılır (002'nin raporu 001'in arşivini açmamalı — K16).

## 5. Nasıl bozulur?
1. İki sütun ayrı isteklerle hesaplanır, arada kayıt girilir → sütunlar farklı ana ait. Önlem: tek iş, tek okuma işlemi (arşiv sütunu hariç: arşiv değişmez).
2. Önceki dönem canlı dosyadan okunur (devirli) → 0,00 görünür, kullanıcı "geçen yıl satış yok" sanır (K13).
3. Bilanço'nun önceki sütunu aynı günün geçen yılı alınır (K6). 4. Cari dönemi olmayan hesap satırı düşer, önceki sütunun toplamı satırlarını tutmaz (birleşim yerine cari dönem hesapları gezilirse; K2).
5. `footerRows` otomatik toplam üretir: kalem + hesap + alt hesap üç kez toplanır. `footers` verilmesi zorunlu (RC:3402).
6. `glAccount` `queryOf` listesine yazılmaz → süzgeç sessizce yok sayılır, Yevmiye'nin tamamı gelir (K11).
7. Sil + aynı adla yeniden aç / aynı adlı iki cari: Büyük Defter'de cari süzgeci KİMLİKLE; Cari sütununda ad + cari no.
8. İki kişi aynı anda büyük dosyada: süren iş paylaşılmazsa iki tam türetme bellekte. 9. Rapor hazırlanırken Yedekten Geri Yükle: §2.8 olmadan Windows'ta EBUSY.
10. Kilit geri alınır / dönem yeniden donar → önbellek anahtarında kilit var (FSR `keyOf`), kapsam yok: dondurma bitince sayaç değiştiği için anahtar yenilenir (DOĞRULANMADI — teste yazılır).
11. Gün döner: "Bugün" düğmesi hatırlanır, tarih yeniden hesaplanır; elle yazılan tarih sabit kalır. 12. 29 Şubat'lı yıl (§2.2).
13. EKSİ TUTAR: report-pdf.mjs `tl` "-200,00 TL" yazar → Excel hücresi SAYI; FS `tlText` "−200,00 TL" (U+2212) yazar → Excel hücresi METİN, toplanamaz (DENENDİ: `excel-eksi.mjs`). Tablo hücreleri
    YALNIZ `tl(minor / 100)` ile biçimlenir; `tlText` yalnız neden cümlelerinde kalır. K1'in −200'ü bunu yakalar (K12).
14. Arşiv göçü ilk rapor isteğine denk gelir → cari sütun onu 120 sn beklemez mi? Arşiv sütunu ayrı söz; hata ya da bakım kipi notla döner.

## 6. Kabul hücreleri (beklenenler ELLE hesaplandı; 1. grup bugünkü kodla da denendi — `yil.txt`)
ŞİRKET ("Örnek Ticaret", Bilanço Esası, KDV %20, bugün 31.12.2026): 10.11.2025 Deniz Yapı'ya hizmet 4.000 + 800 · 01.01.2026 Kasa açılışı 20.000 · 10.02 mal alışı 100 × 100 = 10.000 + 2.000 · 05.03 Deniz Yapı'ya
60 × 200 = 12.000 + 2.400 · 20.03 bu satıştan 5 adet iade 1.000 + 200 · 10.04 kira faturası 2.000 + 400 · 30.04 Kasa'dan maaş 3.000 (Diğer Gider) · 02.05 Kasa → Banka 5.000 · 15.05 kredi faizi 500 · 01.06 demirbaş
6.000 + 1.200 · 10.07 Çınar Ticaret'e hizmet 1.000 + 200 · 01.10 Çınar'ın 1.200'ü şüpheliye + 1.200 karşılık · 01.12 değersiz 1.200 · KDV mahsupları: 2025-11, 2026-02, 03, 04, 06, 07. Tahsilat / ödeme yok.
Stok: 100 − 60 + 5 = 45 × 100 = 4.500 → satışların maliyeti 10.000 − 4.500 = 5.500.
| # | Rapor | Beklenen | Yanlış kod → sayı |
|---|---|---|---|
| K1 | Gelir Tablosu Bu Yıl, Cari Dönem | Brüt Satışlar 13.000 · İndirimler 1.000 · Net 12.000 · Maliyet 5.500 · Brüt Kâr 6.500 · Faaliyet Gid. 5.000 · Faaliyet Kârı 1.500 · Diğer Olağan Gider 1.200 · Finansman 500 · Olağan −200 · Dönem Net −200 | iade stoğa dönmezse maliyet 6.000, net −700; demirbaş gider yazılırsa −6.200; faiz unutulursa 300; karşılıktan sonra değersiz de ikinci kez gider yazılırsa −1.400 |
| K2 | Aynı rapor, Önceki Dönem | Brüt Satışlar 4.000, Dönem Net 4.000, öbürleri 0,00; 770 / 780 / 654 satırları önceki sütunda 0,00 ile durur | cari dönem yinelenirse 13.000; iki yıl birikirse 17.000 |
| K3 | 01.01-31.03.2026 | Net 11.000 · Maliyet 5.500 · Dönem Net 5.500; Önceki Dönem (01.01-31.03.2025) 0,00 | önceki sütun bütün 2025 alınırsa 4.000 |
| K4 | Dört çeyrek | 5.500 · −5.500 · 1.000 · −1.200; toplam −200 = K1 | maliyet dönemlere bölünmezse Ç1 11.000 |
| K5 | Bilanço 31.12.2026, Cari | Kasa 12.000 · Banka 4.500 · 120 18.000 · Stok 4.500 · 190 1.400 · 255 6.000 = Aktif 46.400; 320 21.600 · 360 1.000 · 519 20.000 · Geçmiş Yıllar Kârları 4.000 · Dönem Net −200 = Pasif 46.400 | stok defterden (10.000) alınırsa Aktif 51.900, fark 5.500; önceki yıl kârı unutulursa Pasif 42.400 |
| K6 | Bilanço 30.06.2026 | Cari: Aktif = Pasif 46.600 (190 1.600, Dönem Net 0,00). Önceki (31.12.2025): 120 4.800 = 360 800 + Dönem Net 4.000 | önceki sütun 30.06.2025 alınırsa 0 |
| K7 | Büyük Defter 120, Bu Yıl | Devreden 4.800 B; bakiye 19.200 → 18.000 → 19.200 → 18.000; Dönem Toplamı 15.600 / 2.400; 4 hareket | devreden 0 alınırsa 13.200 |
| K8 | Her hesap: Büyük Defter = Hesap Planı Mizanı | ör. 190 5.400 / 4.000 → 1.400 B · 191 3.800 / 3.800 → 0 · 391 2.600 / 2.600 → 0 · 600 Devreden 4.000 A, 0 / 13.000 → 17.000 A | 600'de devir düşerse 13.000 |
| K9 | Büyük Defter 770 ↔ 770.90 | 5.000 (iki satır) ↔ 3.000 (yalnız maaş) | alt hesap ana hesap gibi süzülürse 5.000 |
| K10 | Büyük Defter 120 + Çınar Ticaret; aynı adlı ikinci cari açılıp 700 borçlandırılınca | 1.200 / 1.200 → 0; ikinci cari 700 B, ilki değişmez | adla süzülürse 1.900 / 1.200 |
| K11 | Yevmiye, hesap 391, Bu Yıl | 4 madde, 13 satır (iki satış 3 + 3, Mart mahsubu 4, Temmuz mahsubu 3) | süzgeç düşerse bütün yevmiye; yalnız 391 satırları 4 satır |
| K12 | K1, K5, K7: ekran = PDF = Excel | satır satır aynı metin; Excel'de tutar hücresi sayı; Excel'de K1'in son satırı −200 | — |
| K13 | 2026 devredilir; 2027 dosyasında Gelir Tablosu 01.01-31.03.2027 ve Bilanço 31.01.2027 | Önceki Dönem: Dönem Net 5.500; Aktif = Pasif 46.400 (arşivden; 591 200) | canlı dosyadan okunursa ikisi de 0 |
| K14 | K13'te arşiv dosyası yerinden alınmış | rapor açılır, Önceki Dönem BOŞ, not cümlesi; cari sütun aynı | 0,00 yazılırsa ya da rapor 409 / 500 ile düşerse kırmızı |
| K15 | Gelir Tablosu 01.12.2025-31.01.2026 elle | istek gitmez, §2.2 cümlesi; adresle 400 `gelir-tablosu-tek-yil` | — |
| K16 | 002'de yalnız 500 nakit giriş | 002: Dönem Net 500, Önceki 0; 001'in sayıları K1. 002 devredilmişken 001'in arşivi açılmaz | şirket karışırsa 300 |
| K17 | 2024 yılı (kayıt yok) | satır yok, §2.2 ipucu; "Tüm Zamanları Göster" düğmesi yok | — |
| K18 | Muhasebe / Personel / Avukat | üç rapor + PDF + Excel 200 / listede yok ve 403 / 403 | — |
| K19 | kilit 31.12.2025, fiş 01.01.2026 (300), sonra kural değişir (§1.1'in verisi) | Gelir Tablosu 2026 nedeni "681: −300,00 TL"; Bilanço "255: 300,00 TL" + "681: −300,00 TL" | bugünkü kod: Gelir Tablosu nedensiz (KIRMIZI görüldü) |
| K20 | v2.5.1 verisi, kilit kaldırılmış, etkin fiş (kasa sınıfı) | iki tabloda neden = fişin tersi + "Ters Kaydedin" cümlesi; Dönem Net −450,00 değişmez | bugünkü kod: neden yok |
| K21 | 2026-07 mahsubu geri alınır / 2025-11 mahsubu hiç yapılmaz | bilgi "Temmuz 2026" / neden "Önceki Yıl KDV Mahsubu Yapılmamış: Kasım 2025"; Gelir Tablosu iki durumda da K1; Bilanço ilkinde Aktif = Pasif 46.600 (190 1.600, 391 200), ikincisinde 46.400 (360 200, 391 800) | neden hiç yazılmaz (bugünkü kod) |
| K22 | 10 kullanıcı aynı anda K1, kapanış sırasında rapor | tek hesap, hepsi aynı yanıt; geri yükleme beklemeden sonra başarılı (Windows'ta CI) | EBUSY |
KOMŞU PAKET BİRLEŞİNCE koşulanlar (K1'in şirketine TEK TEK eklenir; hepsinde Aktif = Pasif):
| # | Kural | Eklenen kayıt | Gelir Tablosu'nda değişen | Kural yanlışsa |
|---|---|---|---|---|
| F1 | S-MMI-1 | 10.02 satış 5.000 + 1.000, 05.03 iptal | Şubat Brüt Satışlar 5.000, Mart 7.000 (12.000 − 5.000), yıl 13.000 | bugünkü silme: Şubat 0, Mart 12.000 |
| F2 | S-MMI-2 | Deniz Yapı'ya 1.750 Alacak Yaz, İndirim / İskonto | İndirimler 2.750, Faaliyet Gid. 5.000 | 770.90'a giderse 1.000 / 6.750 |
| F3 | S-MMI-4 | leasing 2.500 + 500, Finansman Gideri | Finansman 3.000, Faaliyet Gid. 5.000 | 770'e giderse 500 / 7.500 |
| F4 | S-MMI-5 | Çınar'da karşılık 1.200 yerine 500, KDV kutusu işaretli | Diğer Olağan Gider 1.000 (654 500 + 659 500), 191'e 200 | kutu etkisizse 1.200 |
| F5 | S-MMI-3 | — | yalnız ad: "Yurt İçi Satışlar"; bütün tutarlar K1 | — |
| F6 | Gider Ödemesi | 800'lük gider, Karşılığını da Yaz | Faaliyet Gid. 5.800, 320 bakiyesi değişmez, Banka / Kasa −800 | karşılık yazılmazsa 5.000 (kayıt düzeni `go` notundan; DOĞRULANMADI) |

## 7. Komşular (`git grep -l`, aday ağacında)
- `incomeStatementOf|balanceSheetOf` (docs hariç) → üç sunucu dosyası + c6h-esdegerlik, c6h-tek-okuma. `financial-statements|incomeStatement|balanceSheet(` → c6h-* (12), devir-d3-*, devir-p5-ikinci-devir-253,
  devir-ktapos2, p4b-devirli-raporlar-253, msux-oturum-kilidi-253, hesap-plani-sinif-250 (hepsi koşulur; para çekirdeği komşusu sayılır, ders 60: mutabakat ve güvenilirlik testleri birleşimde).
- Rapor altyapısını okuyan 70 test dosyası (`report-center.mjs|hof-report-center|report-files|xlsx-write|report-pdf`): alan yokken çıktı bayt bayt aynı kalmalı → bir PDF ve bir Excel eşdeğerlik testi yeter.
- e2e: run.mjs:838 (katalog sayısını sunucudan okur, sabit değil), senaryo-raporlar, senaryo-bkt2-rapor-merkezi-252, senaryo-d4a11-rapor-merkezi-252, senaryo-defter-243, senaryo-211 (yazım düzeni gezintisi).
- Yeni e2e: `senaryo-mali-tablolar-255` + `senaryo-buyuk-defter-255`; ci.yml, package.json ve kapı listesine ana oturum ekler (ders 49, 58; iş süresi 240 dk sınırı).

## 8. Hız
- BELGEDEKİ SON SAYILAR (bu turda ölçülmedi): 100 bin satır, 20.11.2026 — Gelir Tablosu ~3,1 sn, Bilanço ~5,0-5,3 sn (kilitli; 2.5.0 iş listesi D:687); kilitsiz Bilanço ~4,5-4,8 sn (C6-HESAP §8). S224'te kullanıcıya
  yazılan ~3,3-3,7 / ~5,5-6 sn. 1 milyon satır: ~32-33 / ~58-60 sn. Önbellekten ~4 ms. S224 = A: ilk açılış süresi BİLİNEN SINIR. 2.5.4'te yeniden ölçüldüğü bir kayıt BULUNAMADI.
- GÖÇ İSTEMEYEN KISALTMA: (a) iki sütuna tek canlı türetme (türetme ~2,1-2,5 sn; ikinci kez kurulmaz); (b) arşiv sütunu öbür iş parçacığında aynı anda; (c) ekran → PDF → Excel önbellekten; (d) süren iş paylaşımı.
  Beklenti: iki sütun tek sütundan en çok ~1 sn uzun (TAHMİN, ölçülmedi). KABUL: 100 binde Gelir Tablosu ≤ 5 sn, Bilanço ≤ 7 sn, ana iş parçacığı takılması ≤ 50 ms; aşarsa baş mimara sayıyla.
- Büyük Defter 100 binde ~3 sn beklenir (canlı türetmenin süresi); iş parçacığında olduğu için öbür kullanıcılar beklemez. Yevmiye ve Mizan bugünkü gibi ana iş parçacığında kalır (değiştirmek SONRAKİ SÜRÜME).
- Canlı türetmeyi açık döneme kısmak (B-c (d)) mutabakat denetiminin girdisini de değiştirir → bu sürümde ÖNERİLMEZ.

## 9. Kodu görmeyenlere girdi (kâhin, mali müşavir)
1. Gelir Tablosu tek mali yıl içindedir; yanındaki sütun önceki yılın aynı gün aralığıdır, ay sonu ay sonuna denk gelir.
2. Bilanço bir günün sonu içindir; yanındaki sütun önceki yılın 31 Aralık'ıdır.
3. Önceki yıl devredildiyse sayılar o yılın arşivinden gelir; arşiv okunamazsa sütun boştur ve nedeni yazılır, sıfır yazılmaz.
4. Büyük Defter'de Devreden = dönemden önceki bütün hareketlerin borç eksi alacağı; bir hesabın devreden, borç, alacak ve bakiyesi Hesap Planı Mizanı'ndaki satırına eşittir.
5. Yevmiye'de hesap seçilince o hesabın geçtiği maddeler bütün satırlarıyla görünür.
6. "Kesin Değil" nedenleri tutarı değiştirmez. Yeni nedenler: onay bekleyen açılış kaydı, sınıflandırılmamış tahsilat, güncel olmayan KDV mahsubu, önceki yılın mahsupsuz ayı, kilitsiz dosyada etkin Kural Farkı Fişi.
7. Mahsupsuz bitmiş ay cari yıldaysa yalnız bilgidir. (Kâhin bakımı K-1, K-2, K-3 aynı turda — BILANCO.md §5.5.)
MALİ MÜŞAVİRE: §6'nın şirketi ve beş çıktı (iki tablo, Büyük Defter 120 ve 600, Yevmiye 391). Satışa sunmadan önce gerçek SMMM incelemesi önerisi aynen.

## 10. Bölünme ve süre
| Adım | Kim | İş | Bekler |
|---|---|---|---|
| 0 | ana oturum | §1.2 birleşimi, K19 testi, sürücü | — |
| 1 | Ö (ortak parça) | İLK commit: iki yeni rapor dosyasının ve account-ledger'ın BOŞ iskeleti + `run` alanları + iş türleri (sözleşme §2.1, §2.6); sonra istemci, PDF / Excel, kapanış | 0 |
| 2 | M (mali tablolar) ∥ B (Büyük Defter, Yevmiye süzgeci) | §3'teki kendi dosyaları | Ö'nün ilk commit'i |
| 3 | ana oturum | birleşim, tax.mjs'teki tek satır, iki e2e, hız ölçümü, ekran yürüyüşü, bir tam `npm test`, dar kontrol (yeni ajan) | Ö, M, B |
| 4 | ana oturum | F1-F6 | `fatura` ve `go` birleşince |
- `fatura` / `go` BEKLENMEZ: 1-3 onlardan bağımsız yazılır; sınıflama hesap önekinden yapıldığı için (FS `RANGES`, 611 / 780 / 659 hazır) yeni kurallar ekran kodu istemez. Yalnız F1-F6 onları bekler.
- SÜRE (ajanın kendi yazım hızından; insan iş günü değil): Ö ~10 dk, M ~10 dk, B ~7 dk yazım; M ile B aynı anda. Test koşuları ortak kuyrukta — süreleri bu turda ÖLÇÜLMEDİ, asıl belirleyici onlardır.
- SIKIŞIRSA ÇIKAN (sırayla; iki tablo ve Büyük Defter ÇIKMAZ — karar BM-254-COKLU-AJAN-255): Büyük Defter'in cari süzgeci → mali tablodan Büyük Defter'e düğme → Geçen Çeyrek düğmesi.

## 11. SORULAR
KULLANICIYA: YOK. Yetki, grup adı, karşılaştırma tarihleri, iki yıla taşan aralık ve kilitsiz fiş nedeni önceden karara bağlı (§1, §2.9). Bu pakette yeni para / defter kuralı yoktur.
BAŞ MİMAR KARARI GEREKEN (tutar değişmez):
- BM-1 — Ç6-ÖN'ün hız sapması artık seyrek durum değil (§1.1). Öneri: kabul; kod birleşir, ana oturum "kilit 31.12 + fiş 01.01" verisinde kendisi ölçer. Saniyeler artarsa KALAN sonucu fiş ve kapsam anahtarıyla saklanır.
- BM-2 — Dipnot 3'ün yeni cümlesi (§2.4) kural kitabı metnini değiştirir. Öneri: kabul; kâhin girdisine yazılır.
- BM-3 — Yevmiye'de hesap süzgeci bütün maddeyi gösterir (§2.7). Öneri: kabul; tek hesabın satırları için Büyük Defter var.

## 12. DOĞRULANMADI / OKUNMADI
- Ölçülmedi: hiçbir süre (makinede başka koşular vardı); §8'in beklentileri tahmindir. Tarayıcı, PDF ve Excel çıktısı açılmadı; hiçbir npm testi, sürücü ve kâhin koşulmadı. K1-K9 ve K11'in cari sayıları denendi ya da
  denenen Mizan'dan türedi; K3-K4'ün Ç2-Ç4'ü, K6, K10, K13-K18, K20-K22, F1-F6 yalnız elle hesaptır.
- §1.1 denemesi kural değişikliğini TEST KANCASIYLA kurdu; 2.5.5'in kendi kurallarının eski kilitli yılda fark doğurup doğurmayacağı okunmadı (kararlar "eski kayıtlar değişmez" diyor).
- Okunmadı: `fatura`, `go`, `para`, `kucuk` notları (yazılıyordu); hof-reports.js, hof-export.js (Rapor Merkezi'nin yolu değil: yalnız adları görüldü); Mikro / Logo / Netsis ekranları (hiçbir öneri onlara dayanmıyor).
- SONRAKİ SÜRÜME: Yevmiye'de madde no ve hesap adı sütunu, Hesap Planı Mizanı'nda alt hesap kırılımı, Mizan ve Yevmiye'nin iş parçacığına alınması, 602 / 108 / 360 adlarının parantezleri (S-MMI-3 dışında kalanı).
