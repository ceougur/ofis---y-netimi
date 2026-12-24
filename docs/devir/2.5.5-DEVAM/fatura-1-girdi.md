# fatura-1 — İŞ EMRİ (2.5.5): düzenlenen faturanın yeri, iptalde ters kayıt, finansman gideri türü, KDV indirim dönemi etiketi

Başlama: birleşim ağacının tepesinden, etiket `t255-fatura`. İçinde OLANLAR: zemin (göç 69: `invoices.cancel_date` TEXT, '' varsayılan ve dizini; hesap adları 600, 602, 611), `gunluk`, `go-sunucu` + `go-ekran`, `tablo-m` / `-b` / `-2`, `kucuk-e`, `onizle`. OLMAYAN: `para-1` (ayrı dalda düzeltiliyor; PR'da, accounts.mjs ve INV'de birkaç satırı var — sen oralarda
yalnız §10'un saydığı işlevlerin içine gir, birleştirmeyi ana oturum yapar). Göç YAZMA, defter kuralının sürüm numarasını (`LEDGER_RULE_VERSION`) YÜKSELTME.
BİRLEŞİK KODDA DEĞİŞENLER (iş emri 2.5.4'ün son hâline göre yazıldı; satır numarası değil İŞLEV ADI geçerlidir):
- `gunluk` INV'e sürüm denetimi koydu: `assertInvoiceVersion` düzenleme ve iptal yollarında EDM beklemesinden SONRA bir daha koşar; §3.2'nin denetimleri onun yerini almaz, ondan sonra gelir. Tamamı ödenen taslağın vadesi belge günüdür (`draftPaid`). Fatura Excel'inde birim fiyat dört hanedir.
- Ürünün Alış Fiyatı artık `server/lib/stock-price.mjs`'ten yürür: her alış `stock_price_history`'ye kendi satırını (sahibi, fiyatı) yazar, belge silinince / iptal edilince satırı çıkar. §3.0'ın `firstMove`'u YALNIZ `stock_moves` satırınındır: fiyat geçmişinin `changed_at`'i, `invoiceStock.add`'in fiyatı karta yazan bölümü ve Düzenle'nin 'yeni alış değildir'
  kuralı BUGÜNKÜ GİBİ (şimdiki an). Sınaması: 0l ve 0m'den sonra kartın Alış Fiyatı düzenlemeden önceki kuralla aynı (`test/alis-fiyati-255.test.mjs` yeşil kalır).
- `go-sunucu`: `addEntry`'nin `createdAt` seçeneği vardır. Gider Ödemesi kendi türlerini `server/lib/expense-pairs.mjs` `ORDER`'dan verir; kullanıcının kararı 'faturadaki liste + Maaş ve Personel; Demirbaş, Banka Masrafları, POS Komisyonları yok' (S-PG-1 = A) → §3.9'un `finance` türünü `ORDER`'da `other`dan hemen önceye ekle (adı `EXPENSES`'ten,
  `expenseGl` → 780, alt hesap yok); boş / tanınmayan türün oradaki hesabı (770.90) değişmez. RC'nin gider raporunda Gider Ödemesi satırları da adını aynı listeden alır (elle yazılmış ikinci liste kalmaz). Tür sayısını sayan go testleri: `git grep -n EXPENSE_CHOICES test`.
- `tablo-2`: Bilanço'da geçmiş yıl payı ayrı satır; FS'te yalnız §3.8'in iki çağrısına dokunursun. Yevmiye'nin hesap süzgeci ve Büyük Defter `server/routes/reports-defter.mjs`'te (`hesapBaglami`, `hesapHucresi`, `yevmiyeSuz`).
- `kucuk-e` / `onizle`: hof-invoices.js'te birkaç yazı ve önizleme çağrısı; işine dokunmaz.
Kısaltma: INV = server/routes/invoices.mjs, LED = server/routes/ledger.mjs, GL = server/lib/general-ledger.mjs, TAX = server/routes/tax.mjs, RC = server/routes/report-center.mjs, ISC / INT = server/lib/integrity-scope.mjs / integrity.mjs, SV = server/lib/stock-valuation.mjs,
FS = server/lib/financial-statements.mjs, PR / PL = server/lib/devir/plan-reader.mjs / plan.mjs. Satır numaraları 2.5.4'ün son hâlindendir; kayabilir, işlev adıyla bul.

## 1. KARARLAR
Kullanıcı (23.12.2026, yedi soruya AYNEN: "Hepsinde öneri") → aşağıdaki A şıkları KURALDIR:
- **S-MMI-1 = A:** "İptal, iptal tarihinde ters kayıt yazsın. Asıl madde yerinde kalır: 10.02 B 120 6.000 / A 600 5.000 / A 391 1.000; iptal günü 05.03: B 600 5.000, B 391 1.000 / A 120 6.000. … Aynı ay içinde iptalde de iki madde yazılır, net sıfır. Eski kayıtlar: daha önce iptal edilmiş
  faturalar için geriye dönük fiş yazılmaz (geçmiş ve kilitli dönem değişmez); yeni kural güncellemeden sonraki iptallere uygulanır."
- **S-255-1 = A:** 28 Aralık'ta kesilen fatura 3 Ocak'ta iptal edilirse 2026'dan düşer: Aralık açıksa (kilitsiz, KDV mahsubu yapılmamış) ters kayıt 31 Aralık'a yazılır; Aralık'ın KDV mahsubu yapılmışsa program iptali kabul etmez.
- **S-255-2 = A:** iptalin izi yalnız Ana Defter'dedir (Yevmiye, Büyük Defter, Mizan, mali tablolar, KDV Özeti). Cari ekstresi, formda girilmiş peşin tahsilat ve kilitli ay kuralı BUGÜNKÜ GİBİ.
- **S-255-3 = A:** iptali deftere yazılmış belge ve KDV'si mahsup edilmiş aydaki kaydedilmiş fatura 'Sil' ile silinmez; ilki 'İptal Edildi' diye kalır, ikincisinde 'İptal Et'i kullanın' denir. Taslak ve etkisiz belge bugünkü gibi silinir.
- **S-MMI-4 = A:** "Listeye 'Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)' türü eklensin → 780 … Tanınmayan / boş tür 770.90'a. Eski faturalar değişmez; Düzenle ile türü değiştirilen açık dönem faturası yeniden yazılır."
- **S-255-12 = A** (kullanıcı, 23.12.2026, dört soruya AYNEN: "Hepsinde öneri"). SORU: "Aynı gün, aynı vadeli iki faturadan birini düzeltince ödeme öbürüne geçiyor. Faturalar 1.200 ve 2.400 TL. Müşteri 900 TL ödedi; ilkinden 300, ikincisinden 2.400 TL kaldı.
  İlk faturanın yalnız açıklamasını düzeltirseniz ilkinden 1.200, ikincisinden 1.500 TL kalıyor. Toplam borç aynı." YANIT A: "Ödeme ilk faturada kalsın." → §3.0.
- **S-255-13 = A** (aynı ileti): düzenlenen eski fatura firmanın GÜNCEL bilgisini taşır — bugünkü gibi, kod yok.
BAŞ MİMAR YORUMLARI (teslim notunda gösterilecek; raporunda da yaz): (0) §3.0'da faturanın satırları düzenlemeden ÖNCE durdukları yeri korur, ilk kesildiği ana geri dönmez (2.5.4'te düzenlenip sırası kaymış fatura kendiliğinden yer değiştirmez); cari değişirse cari
satırları yeni caride bugünkü gibi sona yazılır, stok satırları yine yerinde kalır; formda sonradan eklenen peşin ya da çek de faturanın yerini alır; (a) KDV'li banka masrafında Ters Kaydet → ters kaydın günü MASRAFIN günü (§3.2); (b) Stopaj ve Tevkifat Özeti'ne de iptal satırı girer, çünkü rapor "defterle aynı sayı" der (§3.7); (c) değerleme okuması iptal edilmiş stoklu
belgeyi tanır (§3.8); (d) dönem etiketi 191 satırının gününü değil YAZISINI değiştirir (§3.10); (e) alış iptalinde 191'in dönemi = iptal ayı ile KDV İndirim Dönemi'nden geç olan.

## 2. BUGÜN NASIL
- Defter maddesi saklanmaz; her okumada faturadan türetilir. LED:293 yalnız `status = 'issued'` okur, madde GL:686–737 (`journal`, invoices döngüsü) → iptal edilen faturanın maddesi kendi gününden kaybolur.
- `cancel()` INV:3840 (`runCancel`): kilit denetimi :3865, etkilerin geri alınması `reverseEffects` :3812, durum yazımı :3893. Etkiler SİLİNEREK geri alınır (cari satırı, formdaki peşin, stok hareketi, kendi kartı / çeki); ayrı girilmiş tahsilat kalır, bağı düşer.
- `cancel()`i çağıranlar: `cancelInvoiceOnce` (INV:4915, 4937, 4954, 4965, 4968), `deleteInvoice` (:4573), Banka › Ters Kaydet (server/lib/bank/vouchers.mjs:558, `fromBank: true`).
- Şüpheli alacak ayırıcısı carinin kontrol hesabındaki HER alacağı tahsilat sayar (server/lib/doubtful-gl.mjs `applyDoubtfulToJournal`); `entry.doubtful = { skip: true }` taşıyan maddeyi atlar.
- Hızlı kapı ISC:693 yalnız `invoice:` önekli maddeleri toplar. KDV dönem haritaları yalnız `issued` alışları okur: TAX:188 (`vatPeriods`), PR:811 (`kdvMahsupsuzAylar`), PR:873 (`readDevirFacts`).
- Satışların maliyeti = dönem başı stok + 153'ün defter hareketi − dönem sonu stok (FS `estimatedCost`); dönem sonu stok `stock_moves`'tan (SV `loadValuationInput`). İptal hareketi sildiği için §3.1'den sonra ikisi ayrışır.
- Düzenle (`editInvoice` INV:1233) faturanın cari satırlarını, formdaki peşini ve çeki, stok hareketlerini siler (`reverseEffects`), `writeIssued` (INV:3504) yeniden yazar; yeni satırların `created_at`'i DÜZENLEME anıdır. Yazan yerler: `invoiceEntry.add` (accounts.mjs:2415) → `addEntry` (:1168, INSERT
  :1187); formdaki çek / senet ve ciro `applyEffects` (cheques.mjs:309); stok `insertMove` (stock.mjs:364, `invoiceStock.add` :801). Borç sırası, cari ekstresi, Kasa listesi ve stok kartı aynı günün satırlarını `created_at` ile sıralar → düzenlenen fatura günün sonuna kayar (ödeme öbür faturaya geçer, stok kartı ara satırda eksi görünür).
- Gider türleri `EXPENSES` (server/lib/invoice-math.mjs:65) ve `lineAccount` (:90); tanınmayan / boş tür sunucuda "other" olur (INV:2079). Ekran, kullanıcı dokunmazsa listede "Diğer Giderler" seçili GÖRÜNÜR ama BOŞ gönderir (hof-invoices.js:600, 1199, 1835).

## 3. YAPILACAK
**3.0 Düzenlenen fatura yerinde kalır (S-255-12; İLK ADIM, kendi commit'i ve testi; öbür adımlardan bağımsız).** `editInvoice`, `reverseEffects`'ten ÖNCE faturanın en eski cari satırının anını ve yazanını okur:
`SELECT created_at AS at, created_by AS by FROM account_entries WHERE source = 'invoice' AND source_id = ? ORDER BY created_at, rowid LIMIT 1` → `first` (satır yoksa null = bugünkü yol). `writeIssued`'a iki seçenek gider:
- `first`: YALNIZ cari değişmediyse, değiştiyse null. Kullananlar: borç / alacak satırı ve formdaki peşin satırları (`invoiceEntry.add` → `addEntry`), formdaki çek / senedin cari satırı (`invoiceCheques.create` → `insertCheque` → `applyEffects`) ve cironunki (`.endorse` → `applyEffects`).
- `firstMove`: HER ZAMAN (cari değişse de); faturanın stok hareketleri (`invoiceStock.add` → `insertMove`).
Bu satırlarda `created_at` / `created_by` = ilk an / ilk yazan, `updated_at` / `updated_by` = şimdi / düzenleyen AYNI INSERT'te yazılır (ayrı UPDATE yazma: para yazımı denetimi `bank-post-izinli` her yeni UPDATE'i sorar): cari listesi ve rapor önbelleklerinin izi `COALESCE(updated_at, created_at)` okur (INV:6588, accounts.mjs:2570 ve :2589, plan-transfer.mjs:93), şüpheli kaydın 'sonrasında hareket var'
denetimi (`activityAfter`, server/lib/bank/doubtful.mjs) `updated_at`'e de bakar; yazılmazsa eski sayı ekranda kalabilir. `addEntry`'nin `createdAt` seçeneği go-sunucu'dan gelir; `createdBy`'ı sen eklersin. Hepsinin `first`i AYNI andır; aynı andaki satırları `rowid` bugünkü yazım sırasıyla ayırır (fatura → peşin → çek).
DOKUNMA: çekin kendi kaydı ve olayı (`cheques`, `cheque_events`) bugünkü gibi şimdiki an; `applyEffects`'in öbür çağrıları (çek kartı, tahsil, ciro: cheques.mjs:647, :731, :1100) `first` almaz. TUZAK: faturanın `issued_at`'ini kullanma (hücre 0p) · sil-yaz yolunu güncellemeye çevirme · taslak, ilk kesim, 'Kes, Sonra Gönder', iptal ve
Silinenler'den dönüş bu yola girmez. Faturanın kendi taksit kartı sırasını fatura satırından alır; ek kod gerekmez (0j).
**3.1 Defter (LED:293 + GL).** LED sorgusu: `i.status AS status`, `i.cancel_date AS cancelDate` eklenir (`hasColumn("invoices", "cancel_date")` ile; sütun yoksa `''` ve bugünkü koşul — eski arşiv salt okunur açılır); koşul `issued` YA DA (`cancelled` VE `cancel_date <> ''`), süzgeçli yolun `+` düzeni (`X`) korunur.
GL döngüsü: asıl madde bugünkü koddan; ardından `cancelDate` doluysa AYNI satırların borç / alacağı değiştirilmişi: kimlik `invoice-cancel:<id>`, tarih `cancelDate`, İşlem adı "Fatura İptali" (SMM'de "Makbuz İptali"), açıklama `İptal — <belge no> (<gg.aa.yyyy fatura günü>)`, `seq` asılla aynı.
Hesaplar asıldan KOPYALANIR, yeniden seçilmez (iade KDV'sinin yönü tarihe bağlı: `oldReturnVat`). İki maddeye de `doubtful: { skip: true }`. `JOURNAL_CLASS`'a `"invoice-cancel": 23` (20 OLMAZ: aynı gün iptalde kimlik sırasıyla ters kayıt asıldan önce gelir).
**3.2 Ters kaydın günü — TEK işlev** (INV içinde, `cancelDayOf(invoice, { fromBank })`): `fromBank` → faturanın günü. Değilse gün = bugün ile fatura gününün geç olanı; gün > `<fatura yılı>-12-31` ise gün = `<fatura yılı>-12-31`.
`runCancel`'da sıra: durum ve banka denetimleri → `assertOpen(issueDate)` (bugünkü) → YIL DENETİMİ → öbür denetimler → `reverseEffects` → durum yazımı; `cancel_date` AYNI `UPDATE`'te yazılır. Yazmadan önce ayrıca `period?.assertOpen(gün, "Fatura iptali")`.
YIL DENETİMİ: ters kaydın günü `<fatura yılı>-12-31` ise (iptal o gün mü yapıldı, sonradan mı o güne çekildi fark etmez) ve `vat_offsets`'te `month = '<yıl>-12' AND status = 'active'` varsa 409 `invoice-cancel-year-closed` (ek alanlar `month`, `issueDate`); hiçbir şey yazılmaz. `dryRun`'da da çalışır (e-Arşiv EDM'ye gitmeden önce). Faturanın KDV'si 0 olsa da kural aynıdır.

| 31.12 kilitli mi | Aralık mahsubu | Sonuç | Kullanıcı nereye gider |
|---|---|---|---|
| hayır | yapılmamış | İptal olur; ters kayıt 31.12 (iptal günü 03.01 olsa da) | — |
| hayır | yapılmış | 409 `invoice-cancel-year-closed`, aşağıdaki cümle | Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur penceresinde Aralık'ı Geri Al → İptal Et → mahsubu yeniden yap; ya da iade faturası |
| evet | yapılmamış | Bugünkü 409 `period-locked` (fatura günü ≤ 31.12 ≤ kilit); cümle bugünkü | Dönem Kilidi'ni geriye al → İptal Et; ya da iade faturası |
| evet | yapılmış | Önce kilit cümlesi; kilit açılınca ikinci satır | ikisi sırayla |
| yıl DEVREDİLMİŞ | — | Fatura yeni yıl dosyasında yok; arşivde İptal Et yok (bugünkü 'geçen yıl kapalı' yolu, DEĞİŞMEZ) | bu yıl iade faturası; ya da Devri Yenile oturumu: (31.12 kilitliyse kilidi geriye al) → Aralık mahsubunu geri al → İptal Et (ters kayıt 31.12) → mahsubu yeniden yap → Bitir |

Kilit 30.11 iken 28.12 faturası "kilitli değil" sayılır. 20.11 faturası 03.01'de iptal edilirse de ters kayıt 31.12'dir; Kasım mahsubunun yapılmış olması engel DEĞİLDİR (Kasım değişmez, Aralık'ın Hesaplanan KDV'si azalır).
Cümle: "Bu fatura 28.12.2026 tarihli; geçen yılın faturası olduğu için iptali 31.12.2026 tarihiyle yazılır, ama Aralık 2026 KDV mahsubu yapılmış. İptal yapılmadı, hiçbir kayıt değişmedi. Ne yapmalı: Raporlar › KDV Özeti'nde “KDV Mahsup Fişi Oluştur” penceresinden Aralık 2026 mahsubunu geri alın, faturayı iptal edin, mahsubu yeniden yapın; ya da bu yıl iade faturası kesin."
Son parça ("; ya da … kesin") yalnız `kind` satış / alış ve `e_status <> 'cancelled'` iken yazılır (iade belgesinin, makbuzun ve EDM'de iptal edilmiş belgenin iadesi kesilmez).
**3.3 e-Belge (EDM) yolları DEĞİŞMEZ** — sıra, onay, 8 gün, EDM'ye giden istek aynı. `cancel_date` yalnız `cancel()`in programa yazdığı anda dolar:
| Yol | `cancel_date` yazılan adım |
|---|---|
| e-Arşiv / e-SMM İptal Et | ön deneme (`dryRun`, :4915) hiçbir şey bırakmaz → EDM iptali → :4965'teki programda iptal |
| EDM belgeyi hiç almamış ("Hata", 11017) | :4954 |
| Yalnız Programda İptal Et; kâğıt / fiş; onay kutulu e-Fatura | :4968 |
| YARIDA KALAN: EDM iptal etti, program kesildi (belge "Kaydedildi", iz `invoice.e.cancelling`) | boş kalır, defterde yalnız asıl madde. Yeniden İptal Et → EDM "iptal" der → :4937; gün, programda TAMAMLANDIĞI gündür (yıl döndüyse 31.12 ve §3.2 denetimi) |
**3.4 Sil (S-255-3).** `cancel()`e `silent` seçeneği (varsayılan false); yalnız `deleteInvoice` (:4573) `silent: true` verir → `cancel_date` BOŞ kalır, YIL DENETİMİ çalışmaz. `deleteBlock` (INV:4543) iki yeni ret (kod bugünkü `invoice-locked`; `canDelete` / `deleteBlock` alanları aynı işlevden):
- `cancelled`, entegratör izi yok, `cancel_date` dolu: "Bu belgenin iptali Ana Defter'e yazıldı (ters kayıt 05.03.2026); belge silinmez, “İptal Edildi” olarak kalır. Faturalar › İptal Edilenler sekmesinde durur."
- `issued`, bugünkü bütün `issued` retlerinden SONRA, taksit kartı reddinden ÖNCE; belgenin KDV ayında etkin mahsup varsa (KDV ayı = alışta dolu `vat_period`, yoksa belge ayı): "Bu belge Şubat 2026 KDV'sine girdi ve o ayın KDV mahsubu yapıldı; silinmez. İptal Et'i kullanın: belge “İptal Edildi” olarak kalır, ters kayıt iptal gününe yazılır." Belgenin KDV'si 0 ise ilk cümle: "Bu belgenin ayı olan Şubat 2026'nın KDV mahsubu yapıldı; silinmez." (gerisi aynı).
`cancel_date` küçük ayrı sorguyla okunur; **`INVOICE_SQL`'e (INV:617) EKLENMEZ** (aynı metin göç görmemiş arşivde koşulur; sütun yoksa arşiv faturasına iade "arşiv açılamadı"ya düşer). Toplu silme aynı işlevden geçer, belge başına aynı cümle.
Silinenler'den dönüş (`restoreDeleted` INV:4628~): satır `SELECT *` ile saklandığından sütun kendiliğinden taşınır ve hep ''dir → belge "İptal Edildi", ETKİSİZ, defterde madde yok. Kod gerekmez; sınaması yazılır.
**3.5 Kapı ve kilit izi.** ISC:693 süzgeci `invoice:` ya da `invoice-cancel:`. ISC `LOCK_FIELDS.invoices`'a `cancel_date`. INT `LOCK_SQL`'e `invoices_cancel_date_lock` (requires `invoices.cancel_date`, since "2.5.5"): `SELECT id, cancel_date FROM invoices WHERE cancel_date <> '' AND issue_date <= ?1 ORDER BY id`
(koşul FATURA günüyle: `cancel_date` boşaltılırsa kilitli aydaki ASIL madde de kaybolur). `LOCK_SQL_VERSION` "2.5.5" (go-sunucu yükselttiyse dokunma).
**3.6 KDV Özeti** (RC `kdv-ozeti`). Belge kümesi: `issued` + `cancel_date` dolu iptaller (asıl satır, KDV günü bugünkü `vatDay`) + aynı iptaller İKİNCİ kez, tutarları EKSİ, türü ayrı; gün = alışta `vat_period > substr(cancel_date,1,7)` ise `vat_period || '-01'`, değilse `cancel_date`.
Adlar: "İptal Edilen Satış Faturası", "İptal Edilen Serbest Meslek Makbuzu", "İptal Edilen Satıştan İade", "İptal Edilen Alış Faturası", "İptal Edilen Alıştan İade". AYNI küme dört yerde: liste (devirli / devirsiz iki dal), `heads`, `partial` sorgusu. Alt toplamlar: ilk ikisi "TOPLAM Satış", üçüncü "TOPLAM Satıştan İade", dördüncü "TOPLAM Alış", beşinci "TOPLAM Alıştan İade".
TAX `vatPeriods` (:188): alış koşulu `issued` ya da `cancel_date` dolu iptal; ayrıca `invoice-cancel:<id>` → `vat_period` (yalnız `vat_period > substr(cancel_date,1,7)` iken). Aynı harita PR:811 ve PR:873'te (üçü tek yardımcıdan; :873'te `issue_date <= K` kalır). Sütun yoksa bugünkü sorgu.
TAX `figureTable().months()`: 391 ve 191 neti İKİSİ de 0 olan ayı verme (tek faturası aynı ay iptal edilen ay "Mahsup Edilmemiş Ay" görünmesin; mahsup o ayı zaten "KDV hareketi yok" diye reddeder).
**3.7 Stopaj ve Tevkifat Özeti** (RC `stopaj-tevkifat`): aynı küme; iptal satırı `cancel_date` gününde, aynı Taraf, işareti ters, Belge No "<no> (İptal)".
**3.8 STOKLU BELGE — değerleme okuması (ÖNERİLEN; §9'daki sınır yerine).** SV `loadValuationInput(store, { cancelled = false })`; `cancelled: true` yalnız Gelir Tablosu ve Bilanço okumasında (FS `incomeStatementOf`, `balanceSheetOf`). Stok Değerleme raporu (`stockValuationOf`), devir (PR:945) ve stok ekranları BUGÜNKÜ GİBİ.
`cancel_date` dolu iptallerin `goods = 1 AND item_id <> ''` kalemleri TEK sorguyla: fatura gününde asıl hareket, `cancel_date`te tersi. Sınıf: alış `purchase` ↔ `purchaseReturn`; alıştan iade `purchaseReturn` ↔ `purchase`; satış ve satıştan iade `quantity` ↔ `quantity` (değer 0). Miktar işareti: alış ve satıştan iade giriş, öbürleri çıkış; tersi eksi işaretli.
Değer = kalemin TL neti (`net`; dövizde `net × rate`, kuruşa yuvarlı — INV `lineTryNet`). Eklenen satırlardan sonra hareketler tarihe göre KARARLI sıralanır.
**3.9 Gider türü.** `EXPENSES`'e "other"dan hemen ÖNCE `finance: { label: "Finansman Gideri (Faiz, Kredi, Leasing, Faktoring)", account: "780" }`. INV:2079: tanınan tür aynen; tanınmayan / boş → `""`; `lineAccount` yedeği `"770.90"` (yalnız alış yönlü stoksuz kalem). "Diğer Giderler" (`other`) 770'te KALIR.
GL `postLines`: hesap alt hesapsa (`mainOfSub`) satır `{ account: "770", sub: "770.90" }` yazılır. Alıştan iade hesabı asıl kalemin `gl_account`'undan gelir (INV:2062) — DEĞİŞMEZ.
TUZAK: aynı commit'te hof-invoices.js:1835 `expenseCode: line.expenseCode || "other"`; yoksa dokunulmamış her gider 770.90'a düşer. Gelen e-Fatura (INV:6423) zaten "other" yollar; tekrarlayan fatura, kopya ve Düzenle (:4184, :4408, istemci :616) kalemin KAYITLI türünü yollar — kayıtlı türü boş ama hesabı 770 olan ESKİ kalem "other" sayılır (dokunmadan kaydet hesabı değiştirmez).
Gider Raporu (RC:2569): elle yazılmış ad listesi kalkar, adlar `EXPENSES`'ten; türü boş + hesabı 770.90 → "Sınıflandırılmamış", öbür bilinmeyen → "Diğer Giderler" (bugünkü).
**3.10 KDV indirim dönemi etiketi.** Madde fatura gününde kalır, sayı değişmez. Yevmiye Defteri (RC `yevmiye`) ve Büyük Defter'de (server/routes/reports-defter.mjs; yalnız `hesapHucresi` / `hesapBaglami` işlevlerinin içi, `tablo-b` bu iki kapıyı hazır bırakır) 191 satırının Hesap hücresi: "191 (KDV İndirim Dönemi: Ocak 2027)". Kaynak: §3.6'daki TAX haritası (servise `vatPeriodLabels()`; madde kimliği → dönem), okuma başına bir kez;
dönemi maddenin ayına eşit satırda etiket yok. Donmuş deftere sütun eklenmez; hesap süzgeci metne değil hesap koduna bakar.
**3.11 Büyük Defter ve İşlem Kartı.** `invoice-cancel:` önekli satırda Kayda Git → faturanın kartı (`invoice:` ile aynı eşleme). server/lib/bank/movements.mjs `cardOf` (:345): faturası iptal edilmiş masrafın kartında fatura maddeleri bugünkü gibi GÖRÜNMEZ (iki önek de süzülür).
**3.12 Devir.** PL cari döngüsü (:544–556, `chByParty`): `invoice-cancel:` maddesinin cari satır tutarı, carinin AYNI hesabının hem borcundan hem alacağından düşülür (yalnız `chByParty`; `before` ve K bakiyeleri aynen). Yoksa yeni yıl kartına "Devir — Borç Toplamı 6.000 / Alacak Toplamı 6.000" fazladan yazılır.
**3.13 Ekran.** Fatura ayrıntısına (`detail`) yalnız `issued` ve yönetebilen kullanıcıda `cancelEntryNotice`: "Ana Defter'de faturanın kaydı kalır; 05.03.2026 tarihiyle ters kayıt yazılır." (gün §3.2'nin işlevinden). `cancelForm` ve `localCancelForm` girişinin sonuna eklenir. Karttaki iptal şeridi, bildirim ve düğmeler değişmez.
PASİF DÜĞMENİN NEDENİ GÖRÜNÜR YAZI (ürün kuralı): `blocksHtml` (hof-invoices.js:2686) bugün yalnız `issued` belgede satır yazar; iptal edilmiş belgede de, yönetebilen kullanıcıda ve `deleteBlock` doluysa, YALNIZ "Sil kapalı: <deleteBlock>" satırını yazar (yoksa §3.4'ün ilk cümlesi yalnız fare ipucunda kalır).

## 4. DOKUNULMAZ
Cari ekstresi, cari bakiyesi, Cari Mizanı, borç sırası, taksit; formdaki peşinin kendi gününden silinmesi; ayrı tahsilatın bağının düşmesi; stok miktarı ve stok ekranları; Satış / Alış Faturaları, Ba-Bs, Anlık Durum (yalnız kaydedilmiş belge) · LED `expected()` ve Defter Mutabakatı (bütün zamanlar; çift net 0) · `oldReturnVat` ·
2.4.9 kural kopyası (server/lib/ledger-rule-249) · `keepVatDetail` (server/lib/devir/apply.mjs) · 8 gün, seri / numara, Listeden Sil · eski iptaller (`cancelled_at` dolu, `cancel_date` boş): `cancelled_at` HİÇBİR defter kararında okunmaz.

## 5. KABUL HÜCRELERİ (TL; beklenen karardan elle; B borç, A alacak)
Ortak veri O: 10.02.2026 satış 5.000 + 1.000; 12.02 hizmet alışı 2.000 + 400.
| No | Adım | Beklenen | Hangi yanlış kod ne verir |
|---|---|---|---|
| 1 | O; satış 20.02'de iptal; Şubat mahsubu | Yevmiye: satış, alış, iptal, mahsup; 120 borç 6.000 / alacak 6.000; mahsup H 0, İ 400, devreden 400 | silme: 120 hareketi 0 / 0 |
| 2 | Satış 10.02'de kesilip AYNI gün iptal | sıra: önce "Satış faturası", sonra "Fatura İptali" | sınıf 20: ters sıra |
| 3 | O; Şubat mahsubu; satış 05.03'te iptal | 28.02: 120 6.000 B, 600 5.000 A, 391 0, 360 600 A; fiş güncel | silme: 120 0, 391 1.000 B, "Güncel Değil" |
| 4 | 3 + Mart mahsubu | H −1.000, ödenecek 0, devreden 1.000; 31.03: 391 0, 190 1.000 B, 120 0 | tek taraflı kayıt: 391 açık kalır |
| 5 | 3, KDV Özeti | Şubat: Hesaplanan 1.000, Ödenecek 600; Mart: "İptal Edilen Satış Faturası" −1.000, devreden 1.000 | yalnız defteri değiştiren: Şubat Hesaplanan 0 |
| 6 | Yalnız alış; Şubat mahsubu (devreden 400); alış 05.03'te iptal; Mart | 28.02: 770 2.000 B, 320 2.400 A, 190 400 B; Mart İ −400, kullanılan devreden 400, sonuç 0; "azaltan kayıtlar" uyarısı YOK | silme: 28.02'de 770 0 ve uyarı; iki kez düşen: Mart −800 |
| 7 | 12.02 alışı, dönem Nisan; 05.03 iptal | İ: Şubat 0, Mart 0, Nisan 0 | dönemi unutan 400 / −400 / 0; iptal ayına yazan 0 / −400 / 400 |
| 8 | 05.12 satış 1.000 + 200; 28.12 satış 5.000 + 1.000; 03.01 iptal; Aralık mahsubu; devir | ters kayıt 31.12; 31.12: 600 1.000 A, mahsup 200; devir biter; yeni yılda cari 1.200 ve kartta "Alacak Toplamı" satırı yok | iptal günü: mahsup 1.200, devir durur; §3.12 yoksa 7.200 / 6.000 satırları |
| 9 | 8, Aralık mahsubu (1.200) iptalden ÖNCE | 409, cümlede 28.12.2026 ve Aralık 2026; 31.12: 120 7.200 B, 600 6.000 A, 391 0, 360 1.200 A aynen. Mahsup geri alınıp iptal → yeni mahsup 200 | denetimsiz: 391 1.000 B |
| 10 | 9 ama 31.12 kilitli; sonra kilit açılır | önce kilit cümlesi, sonra 9'un cümlesi | tek denetim: ikincisi atlanır |
| 9b | 28.12 satış 5.000 + 1.000; Aralık mahsubu 31.12'de; AYNI gün (31.12.2026) İptal Et | 409, 9'un cümlesi; 391 0, 360 1.000 A aynen, fiş güncel | yalnız "çekildiyse" denetleyen: 31.12'de 391 1.000 B, fiş "Güncel Değil" |
| 11 | 20.11 satış 1.000 + 200, Kasım mahsubu; 03.01 iptal | ters kayıt 31.12; Kasım fişi güncel (200); Aralık H −200 | Kasım mahsubuna bakan: ret |
| 12 | 8 devredildikten sonra Devri Yenile oturumunda 28.12 iptal, mahsup yenilenir, Bitir | oturumda mahsup dururken 409; sonra oturum biter; yeni yıl cari 1.200 (önce 7.200), vergi açılışı 360 = 200 A (önce 1.200) | bugünün tarihi: Bitir durur |
| 13 | O; 28.02 kilitli; 05.03'te iptal | 409; mizan, cari, fiş aynen | kilidi atlayan: Şubat carisi 6.000 düşer |
| 14 | v2.5.3'ün gerçek koduyla 3'ün verisi, burada açılır | 28.02: 120 0, 391 1.000 B (eskisi gibi) | `cancelled_at` okuyan: 120 6.000 |
| 15 | 12.01 ve 10.02'de 6.000'er satış; 20.02 şüpheli 6.000; ikinci fatura 05.03'te iptal | 28.02: 120 6.000, 128 6.000; 31.03: 120 0, 128 6.000 | işaretsiz: 409 "6.000,00 TL fark" |
| 16 | 10.01 satış 10.000 + 2.000; 10.02 iade 5.000 + 1.000; iade 05.03'te iptal | 28.02: 120 6.000, 610 5.000 B, 191 1.000 B; 31.03: 120 12.000, 610 0, 191 0 | 391'e yazan: 191 1.000 kalır |
| 17 | 12.02 mal alışı 10 × 200 + KDV; satış yok; 05.03 iptal; Gelir Tablosu 01.01–28.02 | maliyet 0, kâr 0, `stok-153-farki` uyarısı yok; 31.03'te de 0 | §3.8 yoksa kâr −2.000 |
| 18 | 10.01 alış 10 × 300; 10.02 satış 10 × 500; satış 05.03'te iptal | 28.02 kâr 2.000 (iptalden önceki gibi); 31.03 kâr 0 | §3.8 yoksa 28.02'de 5.000 |
| 19 | 12.02 alış 5.000 + 1.000, tevkifat 900; 05.03 iptal | Stopaj ve Tevkifat: Şubat 900, Mart −900; 360: 28.02 900 A, 31.03 0 | Şubat 0 |
| 20 | 10.02 KDV'li banka masrafı 100 + 20; 05.03 Ters Kaydet | 28.02: 102 masraftan önceki sayı, 320 0, 770 0, 191 0; Yevmiye'de iki madde | iptal günü: 28.02'de 320 120 A |
| 21 | O; Şubat mahsubu YOK; satış Sil; geri yükle | silinir; dönünce "İptal Edildi", defterde maddesi yok | `cancel_date` yazan Sil: 120 6.000 |
| 22 | O; Şubat mahsubu; satış Sil. Sonra İptal Et; yine Sil | iki ret, iki ayrı cümle; 28.02 mizanı 3'teki gibi | denetimsiz: 391 1.000 B |
| 23 | Alış: 2.500 + 500 Finansman; ekrandan türe DOKUNMADAN 1.000 + 200; API'den tanınmayan tür 300 + 60 | 780 2.500; 770 ana 1.300, alt 770.90 300; 191 760; Gider Raporu: adlarıyla üç satır, "Diğer Giderler" 1.000 | istemci düzeltilmemiş: 770.90 1.300; ad listesi eski: iki "Diğer Giderler" |
| 24 | 20.12.2026 alış 2.000 + 400, dönem Ocak 2027 | Yevmiye 20.12'de etiketli 191; Aralık İ 0, Ocak İ 400; 31.12 mizanı 191 400 B | günü taşıyan: 31.12'de 191 0 |
| 25 | e-Arşiv: EDM iptali tamam, program kesilir; ertesi gün yeniden İptal Et | arada yalnız asıl madde; sonra ters kayıt ertesi gün | EDM anını yazan: önceki gün |

**§3.0'ın hücreleri** (KDV 0; her kayıttan önce saat ilerler — aynı ana düşen iki kayıtta test dişsizdir). Ortak veri Y: 02.11.2026'da F1 1.200 ve F2 2.400 (vade ikisinde 02.12); 10.11'de bağsız 900 nakit → açık 300 / 2.400.
| No | Adım | Beklenen | Hangi yanlış kod ne verir |
|---|---|---|---|
| 0a | Y; F1'in yalnız açıklaması düzeltilir, sonra bir kez daha | F1 300, F2 2.400 (iki kayıttan sonra da) | bugünkü: 1.200 / 1.500 |
| 0b | Y; F1'in tutarı 1.300 | 400 / 2.400 | bugünkü: 1.300 / 1.500 |
| 0c | Y; F2'nin açıklaması | 300 / 2.400 | satırı başa alan: 1.200 / 1.500 |
| 0d | 02.11'de 1.200, 2.400, 600 (aynı vade); 10.11 bağsız 1.500; ortadakinin tutarı 2.000 | 0 / 1.700 / 600 | bugünkü: 0 / 2.000 / 300; başa alan: 1.200 / 500 / 600 |
| 0e | 02.11 fatura 1.200, aynı gün 500 tahsilat; fatura düzeltilir; ekstre | +1.200 → 1.200, −500 → 700 | bugünkü: −500 → −500, +1.200 → 700 |
| 0f | 0e, faturanın formunda 200 peşin | +1.200 → 1.200, −200 → 1.000, −500 → 500 | yalnız borç satırını taşıyan: −500 araya girer |
| 0g | 02.11 fatura 1.200, formunda 500'lük çek; aynı gün 300 nakit; fatura düzeltilir | +1.200 → 1.200, −500 → 700, −300 → 400 | çeki unutan: −300 → 900, −500 → 400 |
| 0h | Y'nin faturaları (tahsilat yok); 03.11 Mevcut Borç kartı 1.200 = 2 × 600 (15.01 / 15.02.2027); F1 düzeltilir | F1 0, F2 2.400 | bugünkü: 1.200 / 1.200 |
| 0i | Y'nin alış yönü (iki alış, 900 ödeme); ilk alış düzeltilir | 300 / 2.400 | yalnız satışı taşıyan: 1.200 / 1.500 |
| 0j | F1 taksitli: 600 (02.12) + 600 (02.01); F2 2.400 (02.12); bağsız 900; F1 1.300 yapılır, plan aynı | kart 0 + 650, F2 2.150 | bugünkü: 650 + 650, F2 1.500 |
| 0k | 02.11'de ÖNCE A carisinin 1.200'lük faturası, SONRA B'nin aynı vadeli 1.000'lik F3'ü; 10.11'de B'nin bağsız 900'ü; A'nın faturasının carisi B yapılır | F3 100, taşınan fatura 1.200 (bugünkü gibi) | cari koşulunu unutan: 1.000 / 300 |
| 0l | Aynı gün 10 adet alış, sonra 3 adet satış; alışın yalnız açıklaması düzeltilir; stok kartı | +10 → 10, −3 → 7 | bugünkü: −3 → −3, +10 → 7 |
| 0m | 0l, alışın miktarı 12 | +12 → 12, −3 → 9 | bugünkü: −3 → −3, +12 → 9 |
| 0n | 0l, alışın satıcısı değişir | +10 → 10, −3 → 7 | stokta da cari koşulu arayan: −3 → −3, +10 → 7 |
| 0o | Faturayı bir kullanıcı keser, başkası düzeltir; cari satırı | `created_*` ilk kullanıcı ve an, `updated_*` düzenleyen ve an; Cari Listesi yeni tutarı hemen gösterir | `updated_at` yazmayan: iz aynı kalır |
| 0p | Y, F1 2.5.4'ün GERÇEK koduyla düzeltilmiş (1.200 / 1.500); bu sürümde açılır, F1 dokunmadan kaydedilir | açılışta da kayıttan sonra da 1.200 / 1.500 | `issued_at` kullanan: 300 / 2.400'e kendiliğinden döner |
| 0s | Y'nin faturaları (tahsilat yok); 05.11 şüpheli 1.200; 10.11 F1'e bağlı 900; F1 dokunmadan kaydedilir | 128 = 300, 120 = 2.400 (düzenlemeden önce de sonra da) | bugünkü: 128 = 1.200, 120 = 1.500 |
| 0r | Her düzenlemeden sonra | bakiye, Kasa toplamı, stok miktarı aynı; Mutabakat Testi ve Defter Mutabakatı yeşil | — |

## 6. TESTLER
Yeni: `test/fatura-duzenle-sira-255.test.mjs` (0a–0s). Dokunmadan taramanın iki 'BİLİNEN' işareti kalkar (test/e2e/senaryo-dokunmadan-fatura.mjs): 'aynı gün aynı vadeli iki faturadan ilki' adımının `siraDegisir` listesi ve `bilinen` alanı; 'aynı günün Kasa sırası' adımının beklentisi 0 farktır ve `KASA_SIRASI` izni silinir.
Yeni: `test/iptal-ters-kayit-255.test.mjs` (1–11, 13–22, 25), `test/iptal-ters-kayit-devir-255.test.mjs` (8, 12, ikinci devir), `test/gider-turu-255.test.mjs` (23), `test/kdv-donem-etiketi-255.test.mjs` (7, 24); saat sahte (`config.now`), her biri eski kodda KIRMIZI ve nedeni okunmuş. Tevkifatlı satış, ihracatlı (601) satış, SMM ve dövizli faturada "ters madde = asıl maddenin tersi" değişmezi.
Beklentisi değişebilecekler — yalnız iptalden sonra defter / KDV Özeti / fiş güncelliği ya da iptal belgesinin Sil'i okunan satırlar, yanına "S-MMI-1 / S-255-1 / S-255-3 = A" yazılarak: test/kdv-ozeti-*-251 / -252, c7b-kdv-s4-250, c7b-kdv-donemi-250, banka-230-46-iade-iptal, s160-iptal-yollari-250, stopaj-tevkifat-iade-244, devir-d4a8-kdv-mahsup,
silinenler-donem-kilidi-244, c7b-eski-surum-sinif-250; tür verilmeden 770 bekleyen alış testleri (S-MMI-4: ana hesap aynı, alt hesap 770.90). S4 ("azaltan kayıt sonraki mahsupta") testleri azalışı İPTALLE üretiyorsa azalış artık iptal ayının kendi satırıdır; kuralı sınamak için azalış Düzenle ile üretilir — S4'ün kodu DEĞİŞMEZ.
Dar liste: yukarıdakiler + defter-kaynak-iz-250, kilit-izi-alanlar-250, banka-210-kapi*, hesap-plani-sinif-250, `test/c6h-*`, `npm run test:kahin-defter`, bütün mutabakat ve güvenilirlik testleri (ders 60), kaynak tarayıcılar (ders 58). e2e: senaryo-kdv-mahsup-sonrasi-251, senaryo-kdv-donemi-250, senaryo-fatura-243.

## 7. KOMŞULAR
`grep -rlE --include='*.mjs' '<desen>' test | wc -l`: `/cancel` 140 · `kdv-ozeti` 55 · `vat-offset` 94 · `expenseCode` 76 · `expense_purchase` 77 · `vatPeriod|vat_period` 14 · `stopaj-tevkifat` 7 · `770\.90` 25 · `invoice-locked|deleteBlock` 17. §3.0 için: `/edit` 78 dosya + dokunmadan taramanın üç senaryosu + banka para kapısı testleri (`bank-post-izinli`).
Kodda başlamadan `git grep -nE "status *(=|<>) *'issued'" server` listesini gez: Ana Defter'den türeyen sayı söyleyen okuma çifti görür, gerisi §4. go-sunucu'nun eklediği yeni önek ya da okuma varsa aynı ayrım.

## 8. KILAVUZ (ana oturum yazar)
"İptal edilen faturanın kaydı defterde kalır; iptal gününe ters kayıt yazılır, mahsup edilmiş ayın KDV'si değişmez." · "Geçen yılın faturasını Ocak'ta iptal ederseniz kayıt 31 Aralık'a yazılır; Aralık KDV mahsubunu yaptıysanız önce onu geri alın." · "Faturalı faiz ve leasing giderinde Gider Türü olarak Finansman Gideri'ni seçin."
Görüntüsü değişen: İptal Et penceresi, KDV Özeti, Stopaj ve Tevkifat Özeti, gider türü listesi, Yevmiye Defteri.

## 9. BİLİNEN SINIRLAR
- 2.5.4 ve öncesinde düzenlenip günün sonuna kaymış fatura eski yerine kendiliğinden dönmez (ödeme öbür faturada kalır; toplam borç aynı). Formda sonradan eklenen peşin, o gün daha önce yazılmış hareketin önünde görünür.
- Şüpheli alacaklı caride satıştan İADE (ya da müşteriden alış) iptal edilirse, belgenin günü ile iptal günü arasındaki 128 / 129 / 644 geriye dönük değişir. Ölçülmüş örnek: 12.000 şüpheli ve 12.000 karşılık; 25.02 iade 6.000; 05.03 iptal → 28.02 mizanı 120 0 → −6.000, 128 6.000 → 12.000, 644 6.000 → 0. İptal gününden sonra doğru.
- Formda peşin girilmiş faturanın iptalinde ara tarihli mizanda cari hesap açık görünür (10.02 nakit 6.000, 05.03 iptal → 28.02: kasa 0, 120 6.000 B) — S-255-2 = A. Ara tarihli cari ekstresi ile mizan aynı nedenle ayrışır; Defter Mutabakatı yeşil kalır.
- Şubat'ın Satış Faturaları raporu ile Gelir Tablosu, sonradan iptal edilen fatura kadar ayrışır. KDV'si sonraki yılın ayına bırakılmış ya da KDV'siz Aralık faturası da mahsup yapılmış Aralık'ta iptal edilmez.
- Aralık dışındaki bir ayın KDV mahsubu ayın SON günü yapılır, o ayın faturası AYNI gün iptal edilirse mahsup fişi bugünkü gibi "Güncel Değil" olur (geri al, yeniden yap). KDV'li banka masrafı, KDV'si mahsup edilmiş ayda ters kaydedilirse 191 o ayın sonunda masrafın KDV'si kadar alacak kalır, sonraki mahsup düşer (ölçüldü; bugün de aynı).
- §3.8 birleşmeden önce çıkarılırsa yazılacak sınır: "Stoklu ALIŞ iptal edilirse alış ile iptal günü arasındaki Gelir Tablosu'nda maliyet alış tutarı kadar fazla (2.000'lik alışta kâr −2.000), stoklu SATIŞ iptalinde kâr maliyet kadar fazla (2.000 yerine 5.000) görünür; iptal gününden sonra doğrudur." Önerilmez: Gelir Tablosu aynı sürümde çıkıyor.

## 10. DOSYA ALANI
GL, LED · INV · server/lib/invoice-math.mjs · server/lib/expense-pairs.mjs (yalnız `ORDER`) · TAX · RC (yalnız: kdv-ozeti, stopaj-tevkifat, gider raporu, yevmiye) · server/routes/reports-defter.mjs (yalnız §3.10'un iki kapısı) · ISC, INT · SV, FS (yalnız iki çağrı) · PR (yalnız iki KDV dönem işlevinin içi: `kdvMahsupsuzAylar`, `readDevirFacts`'in dönem haritası; `para-1` aynı dosyada başka işlevlere dokunuyor), PL (§3.12) ·
server/lib/bank/movements.mjs (`cardOf`) · client/assets/hof-invoices.js (:1835, iki iptal penceresi, `blocksHtml`) · testler. server/routes/accounts.mjs'te YALNIZ `addEntry` ve `invoiceEntry.add`, server/routes/cheques.mjs'te YALNIZ `applyEffects`, `insertCheque`, `invoiceCheques.create`, `.endorse`, server/routes/stock.mjs'te YALNIZ `insertMove` ve `invoiceStock.add` (§3.0'ın `first` seçeneği; değersiz payının sütunları fatura-2'dedir). package.json, ci.yml, kılavuz, CHANGELOG ana oturumun.

## 11. HIZ (100 bin satır, önce / sonra aynı kopya)
Hesap Planı Mizanı, KDV Özeti, Gelir Tablosu, İptal Et yazımı (hızlı kapıda kalmalı: kapı "bulgu: gl:…" ile tam denetime düşmez), Cari Listesi. Bütçe: hiçbiri 1 sn VE %20'den fazla yavaşlamaz; Gelir Tablosu ≤ 5 sn. LED:293'teki YA DA koşulunun sorgu planı yazılır (`EXPLAIN QUERY PLAN`).

## 12. SIRA (her adım kendi testiyle ayrı commit + yedek dalı)
0 §3.0 (kendi commit'i ve testi) → 1 §3.1 + 3.2 + 3.4 + 3.5 + 3.6 + 3.7 BİRLİKTE (bölünürse rapor defterle çelişir) → 2 §3.8 → 3 §3.12 + devir testleri → 4 §3.9 → 5 §3.13 + 3.11 → 6 §3.10 (takvim sıkışırsa ilk çıkan). `fatura-2` bu paket birleşince başlar.
