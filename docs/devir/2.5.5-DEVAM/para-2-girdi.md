# İŞ EMRİ `para-2` — ikinci yıl devri: bekleyen POS, iade sınırı, faturanın adı ve tutarı, geçen yılın kârı, bankadaki çek

Amaç: 2026 ve 2027 ardı ardına devredilen şirkette (en erken Ocak 2028) devir bekleyen POS ya da bankada tahsildeki çek yüzünden durmasın, fatura miktarından çok iade alınmasın, iki yıl taşınan fatura kendi numarası ve tutarıyla görünsün.
Bu paket `para-1` birleştikten ve onun bağımsız kontrolü temiz çıktıktan sonra, YENİ ajanla başlar. Satır numaraları 4dc6c5185 ağacındandır; önceki paketlerden sonra kayar, işlev adıyla bul.
K1 = 31.12.2026, K2 = 31.12.2027. "Devir kalemi" = devrin yeni yıla yazdığı açık borç satırı: `devir-<yıl>-kalem-inv:<fatura>` / `…-kalem-line:<satır>`; ikinci devirde iç içe: `devir-2027-kalem-inv:devir-2026-kalem-inv:<fatura>`.

## 1. KARARLAR
- S-KD3-3 = a (kullanıcı): "devirli dosyanın borç sırası devirsiz dosyanınkiyle AYNIDIR". İkinci devirde de geçerlidir: iki kez devredilmiş dosya hiç devredilmemiş dosya gibi davranır. Yeni para kuralı YOK.
- BM-255-PARA-YOLU (BAŞ MİMAR KARARI): carinin geçmişi HER devirde yeniden yazılır (bunu `para-1` yapar; burada yalnız sınanır).
- DEVİR NEDEN DURDU (kullanıcı): bu paket yeni durma nedeni EKLEMEZ, bir nedeni ortadan kaldırır.
- S-255-21 = A (kullanıcı 24.12.2026, AYNEN: "bu sürümde yapılan işlerin konusuysa önerini uygula."): ikinci devirde geçen yılın kârını "Geçmiş Yıllar Kârları"na PROGRAM aktarır. Örnek AYNEN: 2026 kârı 100.000, 2027 kârı 80.000 → 2028'de 2026 için 100.000, 2027 için 80.000 ayrı ayrı görünür. Bu, S-1 = A'nın (kullanıcı 27.11.2026) ikinci yarısıdır: "sonraki devirde önce 570 / 580'e aktarılır". DEVIR-PLANI §11 karar 1'in 'program bunu YAPMAZ' sözü bu kadarıyla kalkmıştır; kâr dağıtımı yine mali müşavirin işidir.

## 2. BUGÜN NASIL
- **Bekleyen POS.** Bankaya geçmemiş POS satışının ≤K satırları yeni yılda iz olarak kalır; izin faturaya bağı kesilip arşiv başvurusuna çevrilir (`server/lib/devir/apply.mjs` `posTraceBondsOf` :406, `posTraceBondsCut` :425; çağrı `pruneNewYear` :504 ve :513). `posTraceBondsOf` yalnız `JOIN invoices … issue_date <= K` ile bulunan bağı görür. 2027'de devir kalemine bağlanmış POS'un hedefi `invoices`'ta yoktur → bağ kesilmez, ikinci devirde kalem budanınca hedefsiz kalır ve devir durur.
- **İade sınırı.** Geçen yılın faturasına iade, arşivden okunur: `server/lib/devir/archive-invoices.mjs` `readArchiveInvoice` (:~78) ve `archiveReturnCandidates` (:~98) iade miktarını yalnız O faturanın arşivinden, onun kesim gününe kadar sayar; çağıran `routes/invoices.mjs` (:674, :1437, :2034, :3994) buna açık dosyanın iadelerini ekler. 2027'de yazılmış iade 2028'de ne açık dosyadadır ne 2026 arşivinde (2027 arşivindedir) → sayılmaz.
- **Ad ve tutar.** `server/lib/devir/plan.mjs` `itemText` (:332) numarayı `docs.get(item.invoiceId)`'den okur; ikinci devirde kalemin `invoiceId`'si boş, sınıfı "elle"dir → "Devir: Borç Yaz (gün)". `server/lib/devir/open-items.mjs` `withOriginalPayables` (:187; `KALEM_ID` :182) iç içe kimlikte yılı 2027, kaynağı `devir-2026-…` sanır, arşivde bulamaz → Fatura Tutarı yerine kalan görünür.
- **Geçen yılın kârı.** Devir, yılın kârını 590'da (zararı 591'de) açar; ikinci devrin kapanışı (`plan.mjs`, `Önceki Yıl Sonucu Fişi` ve N-01 … N-07'yi yazan işlev) gelen 590'ı olduğu gibi bırakıp yenisini üstüne yazar → 2028'de 590 = 180.000 ve Bilanço tek satırda "Önceki Yıl Kârı — Dağıtılmamış (2027) 180.000" yazar (50c21c86e'de denendi).
- **Bankada tahsildeki çek (YAYIMLANMIŞ 2.5.4'te de var; ana oturum üretti).** Çekin kendi durumu bankaya verilince değişmez (`cheques.status` = 'portfolio'; bankada oluşu `cheque_collections`'tan bilinir). Devir, açık evrak için tek olay yazar (`apply.mjs` `writeOpenings` 6. adım: tür `devir`, `to_status` = planın durumu) ve bankadaki çekte bu değer 'bank'tır. İkinci devirde iki yer onu çekin durumu sanır:
  `apply.mjs` arşiv budaması (`cheques.durum`: son olayın `to_status`'u `cheques.status`'a yazılır; tablo 'bank'ı kabul etmez → "beklenmeyen bir sorun") ve `plan-reader.mjs` `chequesAt` (2027'de bankadan geri alınmış çeki hâlâ bankada sayar → Ön Denetim'de 101.01 / 101.02 farkı). Olayın öbür okuyucuları ('portfolio' ile 'bank'ı aynı sayar: `ledger-opening.mjs`, `bank/collections.mjs`, `routes/ledger.mjs`) doğrudur.
- Faturasız borcun kendi günü ikinci devirde doğrudur (`test/iki-kart-devir-254.test.mjs` K30–K30g). Şüpheliden çıkarılmış kart payının ikinci devirde eksik kalması (400 yerine 200) kabul koşusunda yeniden ÜRETİLEMEDİ (400 okundu): H14 yalnız gerileme bekçisidir.

## 3. YAPILACAK
1. **`posTraceBondsOf`:** aynı tablolar ve alanlar (`account_entries.invoice_id`, `.refund_of`, `fin_events.invoice_id`) için ikinci bir sorgu: `t.<alan> LIKE 'devir-____-kalem-%'`, aynı bekleyen-POS olay kümesi, `t.date <= K`. Dönen satır biçimi aynı: `invoiceId` = bağın bugünkü değeri (kalem kimliği), `no` ve `date` = o devir kalemi satırının açıklamasındaki belge no ve gün (`open-items.mjs` `NOTE` / `RETURN_NOTE` kalıpları; dışarı açılıp kullanılır, yeni kalıp yazılmaz). Satır yoksa `no: ""`, `date: ""`.
2. **`posTraceBondsCut` DEĞİŞMEZ:** bağı '' yapar, `archive_refs`'e K2'nin yılıyla başvuru yazar (`archive_id` = kalem kimliği; 9. adımın düzeni). Başvuruyu okuyup adını yazan ekran varsa numara `doc_no`'dan gelir.
3. **Kuyruk:** POS izinin tutarı ikinci devrin açılışında zaten vardır; bağ kesilince para bir daha uygulanmaz. Kod gerekmez, H1 bunu sınar.
4. **İade sınırı:** `archive-invoices.mjs`'e tek yardımcı `returnedInLaterArchives(entries, entry, lineIds)`: `entry`'den SONRAKİ yılların arşivlerinde, her birinin kendi kesim gününe kadar, `status = 'issued'` iadelerin `origin_line_id` başına miktarı. Arşiv başına bir açılış, bir toplu sorgu (`json_each`); fatura başına açılış YOK.
   - `readArchiveInvoice` ve `archiveReturnCandidates` yeni `later` seçeneği alır (sonraki arşivler) ve bu miktarı `returned`'a ekler. Çağıran (`archivedOriginal` :670, arama listesi :3994) `archiveEntries()` içinden, kesim günü AÇIK dosyanın devir tabanından (`period.devirBase()`) büyük olmayan yılları verir. Böylece Devri Yenile oturumunda açık olan 2027 kaynağı kendi arşivinden ikinci kez sayılmaz.
   - Sonraki yıllardan birinin arşivi açılamazsa iade KAYDEDİLMEZ: var olan `archiveUnreadable(yıl)` cümlesi (503), o yılla. Arama listesinde o fatura grubu bugünkü gibi listelenmez.
   - Ret cümlesi AYNEN: "… en çok 0 Adet iade edilebilir (faturada 3, önce iade edilen 3)".
5. **Kalemin adı:** `plan.mjs` `accountRows` açıklaması: kalem önceki devrin kalem satırından geliyorsa (`item.lineId` `devir-<yıl>-kalem-` ile başlıyorsa) yeni satırın açıklaması ESKİ SATIRIN AÇIKLAMASIDIR (belge no, tür, asıl gün hiç değişmez). Okuyucu (`plan-reader.mjs` `readDevirFacts`) bu satırların açıklamasını plana `itemNotes` (satır → açıklama) olarak verir; satırı olmayan kalemde açıklamayı `para-1`'in `historyRows` işlevi üretir. `itemText`'in kendi kuralları ilk yıl için AYNEN; satırın kimliği DEĞİŞMEZ. `belge.no` da aynı açıklamadan dolar (Devir Raporu, Devri Yenile iletileri numarayı yazar).
6. **Fatura Tutarı:** `withOriginalPayables` kimlikten EN İÇTEKİ yılı ve kaynağı okur: son `devir-(\d{4})-kalem-(inv|line):` parçasının yılı ve ondan sonrası. İç içe olmayan kimlikte sonuç bugünküyle aynıdır. `open-items.mjs:181`'deki "BİLİNEN SINIR" cümlesi silinir.
7. **Önceki devrin kart payı:** `plan.mjs:272` önceki devrin payını (`kept`) yeniden yazarken payın KARTINI düşürür; satırda kart yazılmayınca (`source_id` boş) cari 'günleri kesin değil' sayılır ve şüpheli dağılımı eski kurala döner. Yapılacak: eski satırdaki kart kimliği (`source_id`) okunur, yeni satıra AYNEN yazılır (`apply.mjs`'in var olan `kart` yolu). Etiket (`tag`), tutar, vade ve satır sayısı değişmez.
8. **Geçen yılın kârının aktarımı (S-255-21 = A).** Kapanışın İLK adımı, Önceki Yıl Sonucu Fişlerinden ve N-01'den önce:
   - `financial-statements.mjs` `priorResultsOf(store, K)` (`tablo-2` yazdı; dışarı açılır) her geçmiş yıl Y için 590 / 591'in payını verir. Payı 0 olmayan her Y için, eskiden yeniye, K tarihli bir fiş: "Önceki Yıl Sonucu Fişi (Y)", tür `prior-year-result`, sınıf `closing`. Kârda B 590 / A 570.Y; zararda B 580.Y / A 591. Aynı yılın 590'ı ve 591'i birlikte varsa ikisi AYRI aktarılır, netleştirilmez. Fişin kodu `aktarim-<Y>` (kimlik var olan düzende), M4 fişlerinin kodlarıyla (`onceki-yil-<yıl>`) çakışmaz.
   - `priorResultsOf`: aktarım fişinin 590 / 591 satırı fişin yılının değil, aktarılan Y yılınındır (yoksa 2027 arşivinin 31.12.2027 Bilanço'su dönem kârını 100.000 eksik gösterir).
   - `apply.mjs` `voucherResultOf` denetimi ('Arşiv 590 / 591 = Planın Dönem Sonucu'): beklenen, kapanış dışı fişlerin 590 / 591'inden AKTARILAN PAY düşülerek hesaplanır. İşlevin 'program yapmaz' diyen açıklaması yeni karara göre yazılır.
   - 2.5.4 ile devredilmiş dosyada açılış fişinin 590 / 591'i birden çok yılın payını tek tutarda taşıyabilir (Açılış Eşleştirme'yle yazılmış önceki yıl payı; `dk-tablo-2` O1): `priorResultsOf` bugün hepsini K yılı sayıp "(2026) 15.000" yazar. Yıllara dağılım devredilen yılın arşivinden aynı işlevle okunur, kalanı K yılınındır; arşiv okunamazsa satır adı "2026 ve Öncesi" olur. Toplam değişmez.
   - Yeni yılın açılışında 570.Y / 580.Y kendi yıl alt hesabıyla, 590 / 591'de yalnız K yılının sonucu açılır. Açılış Eşleştirme'yle yıl içinde 590'a yazılan tutar (S-DKDV-1 = B) O YILIN kârıdır, aktarılmaz.
   - Ön İzleme ve Devir Raporu: aktarım satırı var olan "Önceki Yıl <Y>" satırının biçimindedir (hesap adı ve tutar). İlk yılın devrinde pay yoktur: çıktısı bayt bayt aynıdır.
   - Devri Geri Al ve 2027'nin Devri Yenile'si bu fişleri öbür devir fişleri gibi kaldırır; yeniden yazılınca TEK fiş kalır.

9. **Bankadaki çek:** OKUYAN iki yer düzelir, yazan DEĞİŞMEZ (2.5.4 ile devredilmiş dosyalarda bu olay zaten 'bank' yazılıdır; okuma düzelince onlar da düzelir, ilk yılın çıktısı bayt bayt aynı kalır).
   - `apply.mjs` arşiv budaması: son olayın `to_status`'u 'bank' ise 'portfolio' okunur (hem atamada hem `WHERE` karşılaştırmasında; `status_date` aynen).
   - `plan-reader.mjs` `chequesAt`: `stateK` 'bank' ise 'portfolio' sayılır; 'bank' kararını bugünkü gibi yalnız `inBank` (K'de açık `cheque_collections` kaydı) verir. Verilme kaydı, tahsil fişinin numarası ve arşiv başvurusu (6b) aynen.

## 4. DOKUNULMAZ
Devir satırlarının kimlikleri, tutarları, vadeleri; açılış fişi; bekleyen POS'un tutarı, valörü ve bankaya geçişi; ilk yıl devrinin bütün çıktısı; `history.mjs`'in biçimi ve ölçütü; durma cümleleri; kuyruk. `renew.mjs` `brokenReturns` AYNEN (yalnız yenilenen yılın faturalarını sınar).

## 5. KABUL HÜCRELERİ
Her hücre: hiç devredilmemiş ikiz ve iki kez devredilmiş dosya (05.01.2027 ve 05.01.2028). Tutarlar TL.
| No | Adımlar | Beklenen | Yanlış kod ne verir |
|---|---|---|---|
| H1 | 01.12.2026 fatura 500 (vade 10.02.2027); 28.12.2027'de faturaya bağlı POS 300, valörü 04.01.2028 | ikinci devir biter; 05.01.2028'de faturada açık 200, bakiye 200, Mutabakat yeşil; arşiv başvurusunda faturanın numarası | bugün devir durur; bağı kesip parayı düşmeyen 500; iki kez düşen 0 (−100) |
| H2 | H1 + 04.01.2028'de POS bankaya geçirilir | bankaya geçen 300 (kesintisiz POS), açık 200 değişmez | bağı yitiren kod ikinci tahsilat yazar: −100 |
| H3 | H1, POS üç taksit (100 + 100 + 100), ilki 28.12.2027'de bankaya geçmiş | devir biter; bekleyen 200; açık 200 | kısmi aktarımda bağı kesmeyen kod durur |
| H4 | 2026'da faturasız Borç Yaz 500; 28.12.2027 bağsız POS 300 | devir biter, açık 200 (bugün de doğru: gerileme) | — |
| H5 | 01.12.2026 fatura 3 Adet × 300; 10.03.2027 iade 2; 10.03.2028 iade 1 | kabul; bakiye 0 | sonraki arşivi bütün iadelerle, kesimsiz sayan kod 1'i de reddeder |
| H6 | H5 + 11.03.2028 iade 1 daha | RET: "en çok 0 Adet iade edilebilir (faturada 3, önce iade edilen 3)"; veri tabanında iade sayısı değişmez | bugün kabul: bakiye −300 |
| H7 | H5'te 2027 iadesi 2027'de iptal edilmiş; 2028'de iade 3 | kabul; bakiye 0 | iptal edilmiş iadeyi sayan kod 3'ü reddeder |
| H8 | H5 (2028 iadesi yok); 2028'de Satıştan İade penceresinde fatura aranır | listede, iade edilebilir 1 | 3 gösteren kod |
| H9 | H5; 2027 yılı için Devri Yenile oturumu; aynı arama oturumda | iade edilebilir 1 (2 kez sayılmaz) | oturumdaki kaynağı arşivden de sayan kod: −1, fatura listede yok |
| H10 | 2027 arşiv dosyası testte adı değiştirilerek ulaşılmaz; 2028'de 2026 faturasına iade 1 | 503 "2027 arşivi açılamadı …"; iade yazılmaz | sessizce 1 kabul eder |
| H11 | 01.12.2026 fatura 200 (vade 10.02.2028), 100'ü şüpheli; iki devir | Açık Faturalar'da numarası FIS…, Fatura Tutarı 200, Kalan 200; ikizle satır satır aynı | bugün "Borç Yaz", tutar 100 |
| H12 | 01.12.2026 fatura 800, 10.12 bağlı 500; iki devir | Fatura Tutarı 800, Kalan 300 | 300 / 300 |
| H13 | 01.12.2026 satıştan iadesi açık kalan (alacaklı) cari, iade 100; iki devir | satır adı iade numarası + "Satıştan İade" | "Cari Kalemi" / "Alacak Yaz" |
| H14 | kart 400 (vade 01.03.2028), şüpheli 200; 10.02.2027'de şüpheliden çıkarılır; ikinci devir | kart Kalan 400, şüpheli 0 | payı yeni yıla kapalı taşıyan kod 200 (bugün 400 ölçüldü: gerileme bekçisi) |
| H15 | 08.06.2026 Borç Yaz 300; iki devir | Alacak Yaşlandırma 20.01.2028'de 591 gün | 384 (ilk devrin gününden) |
| H16 | `para-1` iş emrinin P01 adımları (kart 3×300, vadeler 01.02.2028'den; 10.12.2026'da 3. taksite 300); iki devir | 20.01.2028 Gecikmiş 0, 20.02.2028 300; kart 300, 300, 0; `devir_history`'de cari başına 1 satır, `year` 2027 | geçmişi ilk yılın satırıyla bırakan 2 satır ya da 0,300,300 |
| H18 | 01.12.2026 fatura 400 (vade 10.06.2028); 02.12 şüpheli 400; 05.12 kart 300 (vade 10.01.2027); 10.12 şüpheli 150; 15.12 kart kapatılır; ilk devir v2.5.4'ün GERÇEK koduyla (H17'nin dosyası; `devir_history` satırı yok), ikinci devir bu kodla; ikinci devrin yazdığı geçmiş satırı testte silinip okunur (geçmişli yol kartı kendisi bilir, madde 7'yi sınamaz) | 20.01.2028 Gecikmiş 150, bakiye 700, şüpheli 550; ikinci devrin pay satırında kartın kimliği yazılı | kartı düşüren kod 0 (bugün 0) |
| H17 | v2.5.4'ün gerçek koduyla ilk devri yapılmış dosya; ikinci devir bu kodla | devir biter; H1, H6, H11, H12 doğru | geçmiş yok diye hata veren kod |
| H19 | 01.12.2026 satış 100.000; 10.06.2027 satış 80.000 (KDV'siz, gider yok); iki devir | 2028 açılışında 570.2026 A 100.000, 590 A 80.000; 31.01.2028 Bilanço'sunda Geçmiş Yıllar Kârları 180.000 = 2026: 100.000 + 2027: 80.000, Dönem Net Kârı 0; Aktif = Pasif | bugün tek satır 2027: 180.000; kapanıştan SONRA aktaran kod 570.2026 180.000 |
| H20 | 2026 zararı 30.000; 2027 kârı 80.000; iki devir | 580.2026 B 30.000, 590 A 80.000; özkaynak 50.000 | netleyen kod 50.000 tek satır |
| H21 | H19; 2027 arşivi | 31.12.2027 Bilanço'su: Geçmiş Yıllar Kârları 100.000 (2026), Dönem Net Kârı 80.000; Devir Raporu'nda 2026'nın aktarım satırı 100.000; Mutabakat Testi yeşil | fişi kendi yılına sayan kod: dönem kârı −20.000 |
| H22 | H19 + 2028 kârı 50.000; üçüncü devir | 570.2026 100.000, 570.2027 80.000, 590 50.000 | ikisini bir yıla yazan kod 570.2027 180.000 |
| H23 | H19 + 2027'de Açılış Eşleştirme'yle 590'a 5.000 A | 570.2026 100.000, 590 85.000 | bütün 590'ı aktaran kod |
| H24 | H19; ikinci devir geri alınır, yeniden devredilir; sonra 2027'nin Devri Yenile'sinde 10.000 satış eklenir | geri almadan sonra 2027 dosyası devir öncesiyle aynı; sonunda 570.2026 100.000, 590 90.000; 2026 için TEK aktarım fişi | iki fiş ya da 200.000 |
| H25 | ilk devri v2.5.4'ün gerçek koduyla yapılmış dosya; ikinci devir bu kodla | H19'un sonucu | — |
| H26 | 2026: satış 5.000, gider 5.000 (sonuç 0); iki devir | aktarım fişi yok, 570 / 580 satırı yok; 590 yalnız 2027 | 0 tutarlı fiş yazan kod |
| H27 | v2.5.4'ün gerçek koduyla: 01.03.2025 Kasa açılışı 50.000, Açılış Eşleştirme 500: 40.000 / 590: 10.000; 2025 girişi 700; 2026 girişi 5.000; 31.12.2026 devri | bu kodda 01.01.2027 Bilanço'su: "(2025)" 10.000 ve "(2026)" 5.000 | tek satır "(2026)" 15.000 |
| H28 | H27'nin dosyası, 2026 arşivi testte ulaşılmaz | tek satır "2026 ve Öncesi" 15.000 | "(2026)" 15.000 ya da hata |
| H29 | 01.12.2026 fatura 800 (vade 10.02.2027); 05.12 alınan çek 500 (vade 10.02.2028); 20.12'de bankaya tahsile verilir; iki devir | ikinci devir biter; 20.01.2028'de cari 300, çek Bankada Tahsilde; 10.02.2028'de tahsil edilince banka 500, cari 300; Mutabakat yeşil | bugün devir durur ("beklenmeyen bir sorun") |
| H30 | H29'un çeki 01.03.2027'de bankadan geri alınır; ikinci devir | Ön Denetim temiz; cari 300, çek Portföyde; Çek / Senet portföyü 500, bankadaki 0 | bugün Ön Denetim'de iki neden (101.01 ve 101.02, 500'er TL); yalnız budamayı düzelten kod da burada durur |
| H31 | H29'un çeki bankaya 01.03.2027'de verilir; ikinci devir | cari 300, çek Bankada Tahsilde (bugün de doğru: bekçi) | 'bank'ı her zaman 'portfolio' sayan kod: çek Portföyde |
| H32 | H29'un çeki 10.06.2027'de karşılıksız çıkar; ikinci devir | cari 800, çek Karşılıksız (bekçi) | — |
| H33 | H29 ve H30, ilk devir v2.5.4'ün GERÇEK koduyla, ikinci devir bu kodla | H29 ve H30'un sonuçları | yalnız YAZAN yeri düzelten kod: ikisi de durur |
| H34 | taksitli fatura (2026, 3 taksit); 10.03.2027 iade; ikinci devir (`dk-para-sira`, 2.5.4'te de) | 2028'de iade payı "İade ile Kapanan"da, taksitin KENDİ kalanı ikizinki (ölçülen: ikiz 100) | bugün "Tahsil Edilen"de ve 200. ÖNCE yeniden üretilir; iki kuralla açıklanamıyorsa DUR, rapor et |
| H35 | taksitlere bölünmemiş kalanı olan kart; iki devir (`dk-para-sira`, 2.5.4'te de) | 2028'de kartın Kalan'ı ikizinki (ölçülen: 600) | bugün 250; bakiye ve Gecikmiş aynı. ÖNCE yeniden üretilir |
| H36 (koşuldu, 24.12.2026) | 17.11.2026 fatura 600 (vade 10.01); 18.12 faturaya bağlı 600; 20.12 faturaya iade 50; iki devir | 2028'de Açık Faturalar "Borç (Satıştan İade) 50,00" (devredilmemiş dosya ve 2027 gibi); cari −50 | bugün satır yok: ikinci devir önceki devrin iade kalemini tanımayıp net satıra katıyor. Taksitli faturanın iadesinde satır YOKTUR (artan carinin avansı; `test/devir-goz-255.test.mjs` G9): bekçi |
"Hangi yanlış kod geçerdi?" H1'i, bütün bağları silen kod da geçer: H12'deki 500'ün bağı ve H11'in numarası onu düşürür. H6'yı, geçen yılın faturasına iadeyi tümden kapatan kod da geçer: H5 ve H7 düşürür.

## 6. TESTLER
- Yeni: `test/devir-ikinci-yil-255.test.mjs` (H1–H36; göreli tarih ve sahte saat, `test/fixtures/para-254-ortak.mjs` yardımcıları).
- Eski kodda KIRMIZI ve nedeni okunur: H1, H2, H3, H6, H8, H11, H12, H13, H18, H19–H25, H27–H30, H33. Gerileme bekçisi: H4, H5, H7, H14, H15, H16, H26, H31, H32.
- Beklentisi değişen: `iki-kart-devir-254` K30, K30b, K30c, K30f'deki `ilkYil: true` (yalnız ilk yıl karşılaştırılıyordu; neden "belge numarası 'Borç Yaz' görünür") → kaldırılır, 2028 de tam karşılaştırılır (dayanak S-KD3-3 = a). Başka beklenti değişecekse DUR, rapor et.
- Dar liste: yeni dosya; `iki-kart-devir-254`, `devir-ktapos`, `devir-ktapos2`, `devir-kta-x-pos`, `devir-ktaiade-a-acik`, `devir-ktaiade-b-iade`, `devir-ktaiade-b-alis`, `devir-ktaiade-b-yenile`, `devir-ktaiade-c-iade-kalemi`, `birlesik-d-ktaiade-252`, `d2-yenile-iadeli-fatura-254`, `devir-p345e-matris-253`, `para-1`'in dört dosyası; `npm run test:kahin-defter`; `lisans-servisi-izolasyonu`, `platform-tasinabilirlik`, `yazim-duzeni`, `ci-kapi-listesi`, `kanit-araci`.

## 7. KOMŞULAR
`git grep -l "readArchiveInvoice\|archiveReturnCandidates\|withOriginalPayables\|posTraceBonds" -- server test` · `git grep -lE "31.12.2027|2027-12-31" -- test` (iki yıllık testler). `withOriginalPayables`'ın üç çağıranı (Açık Faturalar ekranı `routes/overview.mjs:391`, rapor `routes/report-center.mjs:2658`, cari kartı `routes/accounts.mjs:2555`) H11 ve H12'de ayrı ayrı okunur; PDF ve Excel aynı satırı taşır.

## 8. KILAVUZA GİRECEK CÜMLE
Yok (kullanıcının yaptığı iş değişmez). Görüntüsü değişen ekran: Açık Faturalar, yalnız iki yıl üst üste devretmiş şirkette numara ve tutar.

## 9. BİLİNEN SINIRLAR
- 2.5.3 / 2.5.4 ile İKİ kez devredilmiş dosyada ikinci devrin yazdığı "Borç Yaz" adı kendiliğinden değişmez (Devri Yenile yazar). En erken Ocak 2028.
- Geçmişi olmayan (ilk devri 2.5.4'te yapılmış) dosyada ikinci devirde kart payı eksik kalırsa ilk yılın Devri Yenile'si düzeltir (hazırlıkta yeniden üretilemedi; karşılaşılırsa adımları rapora yazılır).

## 10. DOSYA ALANI
`server/lib/devir/apply.mjs` (yalnız `posTraceBondsOf`, `voucherResultOf` denetimi ve arşiv budamasının `cheques.durum` deyimi), `server/lib/financial-statements.mjs` (yalnız `priorResultsOf`), `server/lib/devir/report.mjs` (yalnız aktarım satırı), `server/lib/devir/archive-invoices.mjs`, `server/lib/devir/open-items.mjs` (`withOriginalPayables`, kalıpların dışarı açılması), `server/lib/devir/plan.mjs` (`accountRows` açıklaması; :272 payın kartı), `server/lib/devir/plan-reader.mjs` (`itemNotes`, `chequesAt`), `server/routes/invoices.mjs` (yalnız `archivedOriginal` ve arama listesinin çağrısı; bu dosyada `fatura` paketleri varsa onlardan sonra), yeni test dosyası. Ekran, göç, `ci.yml`, kılavuz YOK.

## 11. HIZ
İade kaydı ve arama listesi sonraki yıl arşivi başına BİR salt okunur açılış ekler. 100 bin satırlık dosyada iki yıl devredilmişken Satıştan İade araması önce / sonra ölçülür; saniye düzeyinde kötüleşen birleşmez. Devir süresi değişmez (bir ek toplu sorgu).

## 12. SIRA (her parça commit + kendi yedek dalı)
1) yeni testin H1–H3, H6, H11, H12 hücreleri eski kodda kırmızı · 2) 3.1 (POS) · 3) 3.4 (iade sınırı) + H5–H10 · 4) 3.5–3.6 (ad, tutar) + H11–H13 · 5) 3.8 (geçen yılın kârı) + H19–H28 · 6) 3.9 (bankadaki çek) + H29–H33 · 7) H14–H17 ve `ilkYil` beklentileri · 8) komşular (çek için ayrıca `git grep -ln "cheque_collections\|bank-deposit" -- test`'in devirli dosyaları). DÖNGÜ FRENİ: tek tur; tur sonunda ana oturum tam test koşar; aile başına en çok iki tur.
