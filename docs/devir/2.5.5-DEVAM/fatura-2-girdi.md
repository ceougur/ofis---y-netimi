# fatura-2 — İŞ EMRİ (2.5.5): Değersiz Alacak'ta KDV payı

Başlama: `fatura-1` ana dala birleşince. Zemin hazır sayılır: göç 69'daki `account_entries.vat_minor` (INTEGER, 0) ve `account_entries.vat_detail` (TEXT, ''). Göç YAZMA, `LEDGER_RULE_VERSION`'ı YÜKSELTME.
Kısaltma: DBT = server/lib/bank/doubtful.mjs, DGL = server/lib/doubtful-gl.mjs, GL = server/lib/general-ledger.mjs, LED = server/routes/ledger.mjs, ACC = server/routes/accounts.mjs, INV = server/routes/invoices.mjs, RC = server/routes/report-center.mjs, HA = client/assets/hof-accounts.js.
Satır numaraları 2.5.4'ün son hâlindendir; kayabilir, işlev adıyla bul.

## 1. KARARLAR
- **S-MMI-5 = A** (kullanıcı): "Kutu varsayılan İŞARETSİZ; işaretlenince pay faturadan orantılı (değersiz tutar × faturanın KDV'si / KDV dahil toplamı), yalnız faturalı alacakta. Örnek işaretli: B 129 6.000, B 191 1.680, B 659 2.400 / A 128 10.080 → toplam gider 6.000 + 2.400 = 8.400 (yalnız matrah;
  karşılıktaki KDV payı böylece gelir sayılmış olur — 29/4 parantez şartı); KDV Özeti'nde yazıldığı ayda 'Değersiz Alacak KDV İndirimi (KDVK 29/4)' 1.680. Borç Yaz / açılıştan doğan alacakta pay 0 (KDV beyan edilmemiş). Form uyarısı: 'Yalnız kazai hüküm ya da kanaat verici vesikayla değersiz hâle
  gelen alacakta (VUK 322).' Eski Değersiz satırları değişmez."
- Sorulmadan verilen (teslim notunda gösterilir): karşılık, KDV payı düşülünce kalan zarardan büyükse fazlası **644 Konusu Kalmayan Karşılıklar**'a gelir (yukarıdaki onaylı metnin sonucu). Sonradan gelen tahsilat bugünkü gibi girilir.
- Kural kitabından (BAŞ MİMAR YORUMU): tevkifatlı satışta pay yalnız satıcının beyan ettiği KDV'den; bağlı satıştan iade varsa KDV de tutar da iade düşülmüş hâliyle; pay BİRİKİMLİ yuvarlanır; Yıl Sonu Devri'yle gelen faturanın payı arşivdeki faturadan; Defter Türü Serbest Meslek ise kutu kapalı ve nedeni yazılı.

## 2. BUGÜN NASIL
- `writeOff` (DBT:1281) cari kartına alacak satırı yazar (`doubtfulEntry.add`, ACC:2395; source 'doubtful', `source_id` = şüpheli kayıt). Madde GL:566: B 659 / A cari hesabı; `applyDoubtfulToJournal` (DGL) alacağı 128'e, borcun karşılık kadarını 129'a taşır: `loss.debit -= hit.provisionUsed`.
- Form: HA `doubtfulWriteOffForm` (:1509); sınır ve önerilen tutar `GET …/doubtful/:did/write-off?date=` (`writeOffQuote`, DBT:1263; server/routes/doubtful.mjs:45). Satırın silinmesi `removeWriteOff` (:1382) yükte satırın tamamını (`SELECT *`) saklar; dönüş `reinsert` (ACC:2404) sütunları TEK TEK yazar.
- Carinin borç sırası `obligationsOf(accountId, ledgerOf)` (INV:1004) → `items[]`: `side`, `key`, `kind`, `invoiceId`, `planId`, `lineId`, `vade`, `remaining`, `doubtful` (TL; kalemin şüpheli payı). Faturanın kalemi `invoiceId` taşır; faturanın TAKSİT kartının kalemleri `invoiceId` TAŞIMAZ, yalnız `planId` (koşuldu) → fatura `plans.invoice_id`'den.
- Devirli dosyada (koşuldu) fatura kaleminin `invoiceId`'si BOŞ, `key` = `inv:devir-2026-kalem-inv:<fatura>`; taksit kartının kimliği aynı kalır ama yeni yılda `plans.invoice_id` BOŞTUR, bağ yalnız arşivdeki `plans` satırındadır. Şüpheli payın `lineId`'si `devir-<yıl>-supheli-<kayıt>:<sıra>i.<fatura>` (server/lib/devir/doubtful-piece.mjs `doubtfulPieceOf`: `tag` = `i.<fatura>`, `t.<kart kalemi>`, `f`, eski devirde `k` / `i.bilinmiyor`).
- KDV Mahsup Fişi her maddenin 191'ini okur (server/routes/tax.mjs `figureTable`) → yeni 191 satırı kendiliğinden girer. LED `expected()` ve KDV Özeti yalnız faturalara bakar → elle eklenir.

## 3. YAPILACAK
**3.1 Pay hesabı — yeni modül `server/lib/bank/doubtful-vat.mjs`** (saf işlevler + tek okuma işlevi). `writeOffVatShare({ party, recordId, minor })` → `{ minor, detail: [{ fatura, tutar, pay }], why, note }`:
1. Kalemler: `side = 'receivable'` ve `doubtful > 0`; sıra `vade` artan, eşitse borç sırasının kendi sırası (server/lib/devir/plan.mjs `doubtfulShares` ile AYNI sıra). Kuyruk yazımdan ÖNCEKİ durumdur (aynı işlem içinde, satır yazılmadan).
2. Carinin açık şüpheli kayıtları kayıt günü, eşitse yazım sırasıyla payları sırayla tüketir. Yazılan kaydın önündekilerin kalanı kadar atlanır, sonra `minor` kadar alınır. Yetmeyen kısım faturasızdır (pay 0). İkinci bir kapama kuralı YAZMA.
3. Kalemin faturası: `invoiceId`; yoksa `key` `inv:` ile başlıyorsa son parçası; yoksa `doubtfulPieceOf(lineId).tag` `i.<fatura>`; yoksa `planId`'li kalemde `plans.invoice_id` (yalnız faturanın KENDİ kartı); o boşsa ve kart devirliyse AYNI kart kimliğinin arşivdeki `plans.invoice_id`'si (en yeni arşiv yılından eskiye). Hiçbiri yoksa faturasız; `i.bilinmiyor` / `k` "faturası bilinmeyen"dir. Mevcut Borç kartının kalemi faturasız sayılır (§9).
4. Fatura başına K = (`try_vat` − `try_withheld`) − bağlı KAYDEDİLMİŞ satıştan iadelerin aynı farkı; T = `try_payable` − o iadelerin `try_payable`'ı (kuruş). Fatura canlı dosyada yoksa arşivden (server/lib/devir/archive-invoices.mjs `archiveYearsOf` + `withArchiveDb`, salt okunur, kendi kısa sorgusuyla; `cancel_date` gibi yeni sütun İSTEME).
   Arşivde kesim gününe kadarki iadeler, yeni yılda `original_id`'si faturanın kendisi ya da son parçası o fatura olan `devir-<yıl>-kalem-inv:…` iadeler toplanır.
5. **Pay (birikimli):** W_f = bu faturaya daha önce yazılmış satırların `vat_detail` tutarları + şimdiki pay tutarı; `pay = yuvarla(W_f × K ÷ T) − önceki payların toplamı`; [0, K − önceki] aralığına kırpılır; T ≤ 0 ya da K ≤ 0 ise 0. Yuvarlama kuruşa, yarım yukarı, tamsayı aritmetiğiyle.
   "Son parçada kalan KDV'nin tamamı" kuralı YAZILMAZ (kısmen tahsil edilmiş faturada fazla indirim verir). Kutusu işaretsiz yazılmış satırlar birikime GİRMEZ (`vat_detail` boş).
**3.2 Yazım.** POST `…/write-off` gövdesine `vatShare` (yalnız `true` işaretlidir; yoksa bugünkü davranış bayt bayt). İşaretliyse pay §3.1'den hesaplanır; kutu kapalı olması gereken durumda ya da pay 0'da 400 `doubtful-vat-share` (`field: "vatShare"`, ileti = `why`), hiçbir şey yazılmaz.
Satıra `vat_minor` ve `vat_detail` (JSON) yazılır; sonradan yeniden HESAPLANMAZ. `doubtfulEntry.add` iki alanı alır (boşsa 0 / ''). Yanıta `vatMinor`; işlem kaydına (audit) `vatMinor`.
**3.3 TUZAK — geri yükleme.** `reinsert` INSERT'üne `vat_minor`, `vat_detail` eklenir (`row.vat_minor || 0`, `row.vat_detail || ""`); eklenmezse Silinenler'den dönen satırın payı sessizce kaybolur. Silmede pay satırla birlikte gider; ek kod yok.
**3.4 Madde.** LED: `vat_minor` ana sorguya EKLENMEZ; :127–145 kalıbıyla yalnız `vat_minor > 0` satırları aynı süzgeçle okunup satıra `vatMinor` yazılır (sütun yoksa atlanır). GL:566 dalı: maddenin 659 borcu P kadar azaltılır, hemen ardına B 191 P eklenir (dikkat: `postLines` bu döngüden SONRA tanımlı, burada kullanılamaz).
DGL: karşılık payı düşülürken Z = 659'daki borç − `provisionUsed`; Z > 0 → 659 Z; Z = 0 → 659 satırı yok; Z < 0 → 659 yok, **A 644 |Z|**. 129 satırı bugünkü gibi. Eksi borç HİÇBİR durumda yazılmaz. `allocateDoubtful`, `state`, 128 / 129 toplamları DEĞİŞMEZ.

| W = 10.080, P = 1.680 | 129 B | 191 B | 659 B | 644 A | 128 A |
|---|---|---|---|---|---|
| Karşılık 0 | 0 | 1.680 | 8.400 | 0 | 10.080 |
| Karşılık 6.000 | 6.000 | 1.680 | 2.400 | 0 | 10.080 |
| Karşılık 9.000 | 9.000 | 1.680 | 0 | 600 | 10.080 |
| Karşılık 10.080 | 10.080 | 1.680 | 0 | 1.680 | 10.080 |

Değişmez: 654 + 659 − 644 = W − P (kutu işaretsizken W).
**3.5 Denetimler.** LED `expected()` 191 bloğu: + Σ `vat_minor` (source 'doubtful', silinmemiş cari). 644 beklenen listesinde yok, eklenmez. integrity.mjs `LOCK_SQL`: `account_vat_share_lock` (requires `account_entries.vat_minor`, since "2.5.5", `SELECT id, vat_minor, vat_detail FROM account_entries WHERE vat_minor > 0 AND date <= ?1 ORDER BY id`);
integrity-scope.mjs `LOCK_FIELDS.account_entries`'e `vat_minor`, `vat_detail`. `LOCK_SQL_VERSION` zaten "2.5.5" (fatura-1).
**3.6 KDV Özeti** (RC `kdv-ozeti`): satırın gününün ayında "Değersiz Alacak KDV İndirimi (KDVK 29/4)" — KDV % ve Matrah boş, Belge = satır adedi, KDV = Σ `vat_minor`; `heads.input`'a eklenir; alt toplam "TOPLAM Değersiz Alacak KDV İndirimi". Satır yoksa rapor bayt bayt bugünkü.
**3.7 Okuma uçları.** `GET …/write-off?date=&amount=`: yanıta `vatShareMinor` (bu tutarın payı), `vatShareWhy` (boş = kutu açılabilir), `vatShareNote`. `amount` yoksa ya da okunamıyorsa `offerMinor` ile. DBT `view`: `writeOffs[]`'a `vatMinor`, `groundlessMinor`; `lossMinor` = max(0, W − karşılık − pay).
Kutunun kapalı olma nedenleri (`vatShareWhy`), bu sırayla:
- Serbest Meslek: "Defter Türü Serbest Meslek Kazanç Defteri olduğu için değersiz alacakta KDV payı indirilmez." Defter Türü seçilmemiş dosyada alacağın belgesi Serbest Meslek Makbuzu ise: "Alacak Serbest Meslek Makbuzu'ndan doğduğu için değersiz alacakta KDV payı indirilmez." (karışıksa makbuzdan gelen kısım faturasız sayılır, not satırında adıyla).
- arşiv: "Alacağın faturası geçen yılın arşivinden okunamadı; KDV payı ayrılamaz."
- faturasız: "Bu alacak faturadan doğmadığı için KDV payı yok."
- KDV'siz fatura: "Bu alacağın faturasında KDV yok."
- pay kuruşa yuvarlanınca 0: "Bu tutarın KDV payı bir kuruşun altında."
Bir kısmı faturalıysa kutu açıktır, `vatShareNote`: "Tutarın 2.000,00 TL'si faturadan doğmadığı için o kısma KDV payı hesaplanmadı." (faturası bilinmeyen kısımda "… faturası bulunamadığı için …").
**3.8 Form** (HA `doubtfulWriteOffForm`). Tarih ile Açıklama arasına işaretsiz kutu: **"KDV Payını İndirilecek KDV'ye Al (KDVK 29/4)"**; altında "KDV payı: 1.680,00 TL" (+ `vatShareNote`) ve uyarı: "Yalnız kazai hüküm ya da kanaat verici vesikayla değersiz hâle gelen alacakta (VUK 322)." Kapalıysa kutu pasif, `vatShareWhy` görünür yazı.
Tutar ya da tarih değişince pay aynı uçtan yeniden okunur (bugünkü `ticket` düzeni: geç gelen yanıt yenisini ezmez); kutu okuma sürerken işaretini korur, pay 0'a düşerse işareti kalkar ve pasifleşir; pay yeniden artı olunca kutu açılır ama İŞARETSİZ gelir (işareti yalnız kullanıcı koyar). Yeni alan (vesika tarihi vb.) EKLENMEZ; Açıklama yeter.
Girişteki cümlenin sonuna: "Kutu işaretlenirse KDV payı 191'e, kalanı gidere yazılır; karşılık fazlası 644'e gelir." Onay penceresinde ve bildirimde işaretliyse "KDV payı 1.680,00 TL". Kayıt satırında (HA:1428) tutardan sonra " · KDV payı 1.680,00 TL".
**3.9 Bağlantı.** `context.doubtful` kaydına (server/app.mjs:623) `invoices: () => context.invoices`; INV servisine küçük okuma `doubtfulItemsOf(accountId)` (= `obligationsOf(accountId, () => ledgerFor(accountId))?.items || []`). Döngü kurma: çağrı yalnız Değersiz formunda ve yazımında.

## 4. DOKUNULMAZ
Değersiz sınırı ve öneri tutarı (`writeOffLimitOf`), şüpheli ayırıcı, borç sırası (server/lib/obligation-*.mjs), cari bakiyesi ve ekstre (satır tutarı W'dir, pay görünmez), Karşılık Ayır (KDV ayrılmaz), Şüpheliden Çıkar, 2.4.9 kural kopyası, `INVOICE_SQL`, eski Değersiz satırları, iptal / iade reddi (`writeOffBalanceGuard`).

## 5. KABUL HÜCRELERİ (TL; elle)
| No | Adım | Beklenen | Hangi yanlış kod ne verir |
|---|---|---|---|
| 1 | Fatura 8.400 + 1.680; şüpheli 10.080; karşılık 6.000; değersiz 10.080, kutuya DOKUNMADAN | 129 6.000 B, 659 4.080 B, 191 0; cari 0 | varsayılan işaretli: 191 1.680 |
| 2 | 1, kutu işaretli | 129 6.000, 191 1.680, 659 2.400 (B) / 128 10.080 (A); KDV Özeti'nde o ay 1.680; Mutabakat yeşil | tutarın %20'si: 2.016 |
| 3 | 2, karşılık 10.080 | 129 10.080, 191 1.680 (B) / 128 10.080, 644 1.680 (A); 659 satırı yok | bugünkü çıkarma: 659 −1.680 |
| 4 | 2, karşılık 6.000; önce 4.032, sonra 6.048 (ikisi işaretli) | 1.: 129 4.032, 191 672 (B) / 644 672 (A). 2.: 129 1.968, 191 1.008, 659 3.072 (B). Toplam 191 1.680 | 644 yalnız tam karşılıkta: 1. madde −672 borç |
| 5 | Fatura 10.000 + 2.000; 6.000 tahsil; şüpheli ve değersiz 6.000 (karşılıksız) | 191 1.000, 659 5.000 | "son parçada kalan": 2.000 |
| 6 | Fatura 5.000 + 1.000 (%20) ve 5.000 + 500 (%10), tek belge; %20'lik kalem iade; kalan 5.500 değersiz | pay 500 | iadeyi düşmeyen 717,39 |
| 7 | Borç Yaz 2.000 (vadesi önce) + fatura 5.000 + 1.000; şüpheli 8.000; değersiz 5.000 | pay 500 (3.000'in payı); formda 2.000,00 TL notu | bütün tutara orantı 625; yalnız faturaya yazan 833,33 |
| 8 | Fatura A 10.01: 5.000 + 1.000; B 10.02: 5.000 + 500; şüpheli 11.500; değersiz 8.000, sonra 3.500 | 1.181,82; 318,18; toplam 1.500,00 | ortalama 1.043,48; yeniden eskiye 916,67 |
| 9 | 8'in faturaları; iki şüpheli kayıt: önce 6.000, sonra 5.500; yalnız İKİNCİ kayda değersiz 5.500 | pay 500 | önündeki kaydı atlamayan 916,67 |
| 10 | Fatura 100 + 10; değersiz 36,67 + 36,67 + 36,66 | 3,33 + 3,34 + 3,33 = 10,00 | ayrı yuvarlayan 9,99 |
| 11 | Satış 10.000 + 2.000, tevkifat 1.800 (cariye 10.200); tamamı değersiz | pay 200 | tevkifatı unutan 2.000 |
| 12 | 2 → Değersiz satırını sil → Silinenler'den geri yükle | 191: 1.680 → 0 → 1.680; `vat_detail` aynı | 3.3 yoksa dönüşte 0, 659 4.080 |
| 13 | Yalnız Borç Yaz 3.000; şüpheli; form | kutu pasif, "Bu alacak faturadan doğmadığı için KDV payı yok."; API'den `vatShare: true` → 400, satır yok | sessizce 0 yazan |
| 14 | 2'nin faturası 10.11.2026'da; şüpheli ve karşılık 2026'da; devir; 20.02.2027'de değersiz | pay 1.680 (arşivden); Şubat 2027 KDV Özeti'nde; 191 Şubat mahsubuna girer | 0 |
| 15 | 14, arşiv dosyası okunamıyor | kutu pasif, arşiv cümlesi; kutusuz yazım bugünkü gibi olur | 500 hatası |
| 16 | 3 taksitli fatura 5.000 + 1.000; tamamı şüpheli ve değersiz | pay 1.000 | kart kalemini faturasız sayan 0 |
| 16b | 16'nın faturası 2026'da; tamamı şüpheli; devir; 2027'de değersiz | pay 1.000 (bağ arşivdeki karttan) | yalnız canlı `plans.invoice_id` okuyan 0 |
| 17 | Defter Türü Serbest Meslek; 2 | kutu pasif, neden yazılı; API 400 | açık bırakan |
| 17b | Defter Türü seçilmemiş; Serbest Meslek Makbuzu 5.000 + 1.000'den doğan alacak, tamamı şüpheli; form | kutu pasif, makbuz cümlesi; API 400 | yalnız Defter Türü'ne bakan: pay 1.000 |
| 17c | Borç Yaz 2.000 (vadesi önce) + fatura 5.000 + 1.000; tutar 5.000 (kutu işaretli) → 2.000 → 5.000 | 2.000'de işaret kalkar, pasif; 5.000'de kutu açık, İŞARETSİZ | işareti geri koyan: kullanıcının koymadığı 500 |
| 18 | 2; o ayın mahsubu; Değersiz satırı silinir | bugünkü kural: azalış sonraki mahsupta 1.680 düşülür | — (DEĞİŞMEZ) |
| 19 | v2.5.4'ün gerçek koduyla yazılmış değersiz (1'in verisi), burada açılır | 129 6.000, 659 4.080; hiçbir sayı değişmez | geriye dönük pay yazan |
| 20 | Aynı adlı iki cari; yalnız birinde 2 | öbür carinin satırı ve payı yok | ada göre eşleyen |

## 6. TESTLER
Yeni: `test/degersiz-kdv-payi-255.test.mjs` (1–13, 16, 17–20), `test/degersiz-kdv-payi-devir-255.test.mjs` (14, 15, 16b; ikinci devir), `test/e2e/senaryo-degersiz-kdv-payi-255.mjs` (1, 2, 7, 13 ekrandan; kutu komşu alanlarla aynı yazı ailesi / punto). Saat sahte; eski kodda KIRMIZI ve nedeni okunmuş. Mutasyon: birikimli yuvarlama, 644 dalı, kayıt atlama.
e2e'nin ci.yml ve package.json satırını ana oturum ekler. Beklentisi değişecek test beklenmiyor (kutu yok = bugünkü); değişen çıkarsa DURUP nedenini yaz.
Dar liste: bütün `test/supheli-*`, `test/banka-230-supheli*`, d1-supheli-*-254, devir-d3-supheli, devir-d4a5-supheli, kdv-ozeti-*, c7b-kdv-*, kilit-izi-alanlar-250, banka-210-kapi*, silinenler testleri, bütün mutabakat ve güvenilirlik testleri (ders 60), kaynak tarayıcılar (ders 58);
e2e senaryo-degersiz-siniri-m2-251, senaryo-degersiz-iptal-m2t2-251.

## 7. KOMŞULAR
`grep -rlE --include='*.mjs' '<desen>' test | wc -l`: `write-off` 28 · `kdv-ozeti` 55 · `vat-offset` 94. Kodda: `git grep -nE "lossMinor|provisionUsed|doubtfulEntry|'doubtful'" server client`.

## 8. KILAVUZ (ana oturum yazar)
"Değersiz Alacak Yaz'da **KDV Payını İndirilecek KDV'ye Al** kutusunu yalnız mahkeme kararı ya da aciz vesikası varsa işaretleyin; program payı faturadan hesaplar." · "Değersiz yazdığınız alacak sonradan ödenirse gelir ve KDV kaydını mali müşaviriniz yapar."
Bugünkü "Değersiz alacağın KDV payını mali müşaviriniz elle kaydeder." cümlesi (DestekOfis-Kullanim-Kilavuzu.html:253) KALKAR. Görüntüsü değişen: Değersiz Alacak Yaz penceresi, KDV Özeti.

## 9. BİLİNEN SINIRLAR
- Değersiz yazılıp KDV'si indirilen alacak sonradan tahsil edilirse normal tahsilat girilir, cari o kadar alacaklı görünür (3.024 tahsilat → 3.024 alacaklı); gelir ve KDV kaydı elle.
- Payı alınmış faturanın KDV oranı sonradan Düzenle ile değişirse saklı pay kalır. Önceki yıl kısmen değersiz yazılmış faturada yeni yılın parçası arşivdeki parçayı birikime katmaz: toplam en çok 1 kuruş oynar.
- Mevcut Borç kartına alınmış faturanın alacağında ve eski sürümle (2.5.3 ve öncesi) devredilmiş, faturası yazılmamış şüpheli payda pay 0; nedeni formda yazar (ikincisini Devri Yenile düzeltir).
- KDV beyannamesindeki satır (111) ve borçlu ek formu programda doldurulmaz.

## 10. DOSYA ALANI
server/lib/bank/doubtful-vat.mjs (yeni) · DBT (`writeOff`, `writeOffQuote`, `view`), server/routes/doubtful.mjs, DGL (karşılık düşümü; ikisi de go-sunucu'dan sonra) · GL (yalnız 'doubtful' dalı), LED (küçük okuma, `expected` 191) · ACC (yalnız `doubtfulEntry`; para-1 ile aynı anda açıksa bu parça tek commit'te ana oturuma bildirilir) · RC (yalnız `kdv-ozeti`) ·
INV (yalnız `doubtfulItemsOf`) · integrity.mjs, integrity-scope.mjs · server/app.mjs (:623) · HA (yalnız `doubtfulWriteOffForm` ve kayıt satırı; go-ekran'dan sonra) · testler. Borç sırası, plan.mjs, tax.mjs ve archive-invoices.mjs'e GİRMEZ (yalnız dışa açık işlevlerini kullanır).

## 11. HIZ (100 bin satır)
Değersiz formunun okuması (`GET …/write-off`), Değersiz yazımı, Hesap Planı Mizanı, KDV Özeti. Bütçe: hiçbiri 1 sn VE %20'den fazla yavaşlamaz. Kuyruk yalnız o carinin; arşiv yalnız devredilmiş payda ve yıl başına bir kez açılır; defterde bütün cari satırlarına sütun eklenmez.

## 12. SIRA (her adım kendi testiyle ayrı commit + yedek dalı)
1 §3.1 saf hesap ve birim testi → 2 §3.4 + 3.5 + 3.2 + 3.3 birlikte → 3 §3.6 → 4 §3.7 + 3.9 → 5 §3.8 form ve e2e → 6 devirli hücreler. DOKUNMADAN KAYDET: bu pencere yeni kayıt açar, düzenleme penceresi değildir; listeye satır yerine hücre 1 (kutuya dokunmadan kayıt = bugünkü defter) yazılır.
