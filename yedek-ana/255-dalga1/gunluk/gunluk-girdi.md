# 2.5.5 `gunluk` — İŞ EMRİ: günlük iş incelemesinin bulguları (G1–G10)

Ajan: `gunluk`. Taban: `t255-taban` (2.5.4'ün son hâli; satırlar ace3aad17'ye göre, işlev adı esastır). Göç YOK, yeni sütun YOK, defter kuralı sürüm numarası YÜKSELMEZ. Kısaltma: `C/` = `client/assets/`, `S/` = `server/`, INV = `S/routes/invoices.mjs`, HINV = `C/hof-invoices.js`.

## 1 KARARLAR (açık soru YOK; dört yanıt da kullanıcının, 23.12.2026)
- "Önerini uygula, 2.5.5 e bırak, tasnif et ve sıralamasını ve yapacak ajanı, betiğini belirle" · "Hepsinde öneri" (18:54) · "Sorularına önerilerini uygula. …" (20:33). Seçilen şıkların metni AYNEN:
- G7, S-255-11 = A: "Miktar, fiyat, tarih ve müşteri aynıysa taksitlere dokunulmasın."
- G3, S-255-16 = A: "Elle değiştirdiğiniz taksitler kalsın, fark son taksite yazılsın: 300, 300 (25 Ocak), 360. Elle dokunulmamış taksitler bugünkü gibi eşit bölünsün; bu, önceki kararınızla aynı." (tutar azalınca da: 900 → 840'ta 300, 300 (25 Ocak), 240). S246 = B ve S249 = A dokunulmamış kartta geçerlidir.
- G1, S-255-17 = A: "Kutuda 400 kalsın, altında “Müşterinin borcu 300 TL, 100 TL'yi Mahsup Et ile bu faturadan düşebilirsiniz” yazsın. Taksit kartında da böyle karar vermiştiniz."
- G4, S-255-18 = A: "İptal edilen faturanın fiyatı sayılmasın, halılar 2.000 TL ile geçsin." (faturasız 20 halı 100 TL'den; 28 Aralık'ta yanlışlıkla 1.000 TL'den yazılan alış 5 Ocak'ta iptal; yıl sonu devri).
- HIZ İLKESİ (21.12.2026): milisaniye farkı bulgu değildir.
- BAŞ MİMAR KARARLARI: G2'nin ölçüsü faturanın ve KENDİ evrakının en yeni `updated_at`'idir, e-Belge durumu değişmişse de ret verilir · G4 fiyat geçmişini belge hiç yazılmamış gibi yeniden yürütür, satır silmez · G5'te programın doldurduğu 'İlk Vade' de tarihi izler · G6'da faturanın eki (numara, not) korunur · G9'da cümle yolun yönüne göre 'ödeme' / 'tahsilat' der · G3'te elle değiştirilmiş kart adı da taşınır; son taksit azalışa yetmezse geriye doğru kesilir; fatura tarihi değişse de elle verilen taksitler kalır (kalan bir vade yeni tarihten önceyse bugünkü yeni plan).

## 2 BUGÜN NASIL
- G1 HINV:2887 `payForm(doc)`: :2913 `HOF.bank.attachPicker(form, { methodName, card, direction })` POS seçeneği vermez; :2918–2930 `onSubmit` gövdeyi elle kurar (`kind, amount, date, method, invoiceId, note, bankAccountId`), POS alanları gitmez. Sonuç: tek POS'ta seçim ve taksit sorulmadan yazılır, iki POS'ta sunucu 400 "POS seçin: …" der ve seçecek kutu yoktur. Aynı form fatura kartından, Takvim'den ve zilden açılır (`payDoc` :4107). Doğru örnek: `C/hof-accounts.js:1306–1307` (seçici) ve :1373–1375 (`HOF.bank.accountBody`); POS alanlarını `C/hof-bank.js:3293–3315` `accountBody` düzenler. Kutunun tutarı `doc.open`; müşterinin Alacak Yaz'ı ya da açık alış faturası varsa borcu bundan küçüktür, form söylemez.
- G2 Üç yazım yolu sürüm bakmaz: `PUT /invoices/:id` INV:4428, `/issue` → `issueDraft` :4441, `/edit` :4476 → `editInvoice` :1233. `holdInvoice(…, "editing")` yalnız AYNI ANDAKİ iki isteği ayırır. INV:623 `updatedAt`'i okur ama `detail` (:1478) yanıta koymaz. Çek kartından vade / no / banka düzeltilince yalnız `cheques` satırı değişir; açık fatura formu kaydedilince evrak formdaki eski bilgiyle yeniden yazılır (INV:3705–3712). Programın ortak denetimi: `S/lib/row-version.mjs` `assertRowVersion` (kullananlar plans, stock, accounts, cash).
- G4 Kartın Alış Fiyatı'nı yazanlar `S/routes/stock.mjs:811` (`invoiceStock.add`) ve :490 (Stok › Giriş). Geri alan yok: `reverseEffects` INV:3850 → `removeFor` stock.mjs:815 ve hareket silme :601 yalnız hareketi siler. `stock_price_history` (göç 61, `S/lib/migrations.mjs:1864–1893`; `id, item_id, old_price, new_price, changed_at`) kart fiyatının her değişikliğini tetikleyiciyle saklar; tetikleyici yalnız `updated_at` da değiştiyse yazar. Tek okuyucusu yıl sonu devridir: kesim gününden (K) sonraki İLK satırın `old_price`'ı K'deki fiyattır (`S/lib/devir/plan-reader.mjs:161–170`); faturalı alışı kalmayan ürünün açılış değeri onunla kurulur. Aralık alışı Ocak'ta iptal edilince yalnız kartı düzeltmek yetmez: K fiyatı yine yanlış okunur.
- G5 HINV:1956 `calcOnce` boş vadeyi `calc.dueDays` ile bir kez doldurur ve elle yazılmış vadeden ayırmaz; :652 `dueOf` yalnız `dueFollows` (Düzenle) hâlinde tarihi izler. `dueDays` cariden, yoksa Fatura Ayarları'ndaki varsayılan Vade Günü'nden gelir (INV:4344). 'İlk Vade' :2201–2205'te program tarafından bir kez dolar (ertesi ay, gün en çok 28).
- G6 `S/routes/cheques.mjs:302` `noteFor` metni kurar. `PUT /cheques/:id` (:602–667) tutar, cari, kart, tarih değişince (`coreChanged` :539) satırları yeniden yazar; yalnız vade / no / banka değişince yazmaz. Metni taşıyan satırlar: (1) `account_entries.note` (`source = 'cheque'`, `source_id` = evrak; alındı, verildi, ciro edildi, karşılıksız); (2) `plan_entries.note` (`cheque_id`; taksite sayılan tahsilat ve ters kaydı); (3) `fin_events.description` (`cheque_deposit`, `cheque_withdraw`; `S/lib/bank/collections.mjs:169` `describe`). Tahsil / ödeme para satırının açıklaması canlı kurulur (`S/lib/bank/money-lines.mjs:212`), dokunulmaz.
- G7 stock.mjs:588–589: iadenin her düzeltmesi `undoReturnCuts` + `trimReturn` çağırır. İade faturasında `editInvoice` :1342 `reverseEffects` → :1346 `undoReturnCuts` → :1348 `paymentInput` → `writeIssued` :3742 `retarget`, :3744 `captureArchivedHeld`; `payment_json` baştan yazılır (:3601), kesim kaydı kaybolup yeniden doğar.
- G8 money-lines.mjs:697–706 `flows()` 'fee' sorgusu POS geçişinin (`pos_settlement`) komisyonunu ayrı gider sayar; Banka Bakiye Raporu saymaz. Çağıranlar `S/routes/bank.mjs:78` (Genel Bakış), `S/routes/overview.mjs:127` (Anlık Durum).
- G9 hof-bank.js:2941–2963 `pickerHtml` ("… kredi kartına yazılır." / "… hesabına yazılır."), :3160–3175 `syncBalances` ('İşlemden Sonra') açılış tarihine bakmaz; `syncBalances` ve `reloadBalances` (:3181) bakiye yetkisi olmayan kullanıcıda ilk satırda döner. Sunucu bakar (`S/lib/bank/module-ref.mjs:75–77, 100–150`): yeni satırda hesap kimliği gitmemişse satır hesapsız yazılır; kimlik gitmişse ya da satırın önceden hesabı varsa 409 `bank-before-opening`. Hesap listesi `openingDate`'i zaten döndürür (`S/lib/bank/accounts.mjs:874`). Fatura formunun peşin satırı HINV:1456, :1528–1566.
- G3 INV:3462 `ownPlanToKeep`, :3471 `samePlanShape`, :3725–3736: ödeme planı aynı değilse kart kaldırılır, `createForAccount(user, doc.account, { …, note: what })` ile yenisi kurulur; not, grup, telefon, kayıt bağı, kart numarası ve elle verilen vade / tutar / açıklama gider.

## 3 YAPILACAK
**G1 · Faturadan tahsilat**
1. HINV:2913 seçiciye `pos: sale ? {} : null` eklenir. Kutular cari formundaki ile AYNI bileşendir (`hof-bank-pos.js` `fieldsHtml`), yeni metin yazılmaz.
2. `onSubmit`: `const body = { ...data, kind: sale ? "in" : "out", invoiceId: doc.id }; HOF.bank?.accountBody?.(body, data.method);` — elle kurulan `account` / `body` satırları kalkar. Alışta kart (`cardAccountId` → `bankAccountId`) ve Havale / EFT bugünkü gövdeyi verir. 'Çek / Senet' dalında `HOF.cheques.newFor`'a ayrıca `date: data.date, note: data.note` verilir (bu iki alanı kullanmayı `go-ekran` yazar). Kayıt yolu ve sunucunun hareket ucu değişmez.
3. S-255-17: `detail()`'e seçenek `payHint` eklenir (varsayılan KAPALI); açıkken yanıta `payHint: { balance, offset }` ya da `null` girer. Seçeneği yalnız ekrana kart döndüren TEKİL yanıtlar açar: `GET /invoices/:id`, taslağı kaydeden / kesen ve Düzenle'yi bitiren yanıt, mahsup ekle / kaldır. Toplu kaydetme (`issueDraft`'ı döngüyle çağırır), toplu PDF (`pdfFor`), e-Belge gönderim / durum yolları ve `confirmDraft` AÇMAZ (belge başına cari defteri okunmasın). Yalnız kaydedilmiş, satış yönlü (sale, smm), taksit kartı olmayan (`planId` boş), gösterilen açığı > 0,004 belgede ve `accounts.view` yetkisi olan kullanıcıda hesaplanır. `balance` = `ledgerBalanceMinor(store, row.accountId) / 100` (`S/lib/bank/doubtful.mjs:828`; cari kartının bakiyesiyle aynı kaynak; INV:41 o dosyayı zaten içe aktarır). `balance ≥ açık − 0,004` ise `null` ve adaylar HİÇ okunmaz. Değilse `offset = min(açık − max(balance, 0), Σ offsetCandidates(row, user).invoices[].shownOpen + Σ entries[].left)`; `offset ≤ 0,004` ise `null`. `invoices.manage` yetkisi olmayana `offset: 0` döner.
4. `payForm`: kutu `doc.open` ile dolar (DEĞİŞMEZ). `payHint` varsa `intro`'nun ve `help()` metninin sonuna tek cümle eklenir (tutarlar formun `money()` biçimiyle): borç varsa "Müşterinin borcu 300,00 TL, 100,00 TL'yi Mahsup Et ile bu faturadan düşebilirsiniz."; borç yoksa (≤ 0) "Müşterinin borcu yok, 400,00 TL'yi Mahsup Et ile bu faturadan düşebilirsiniz."; `offset` 0 ise yalnız "Müşterinin borcu 300,00 TL." Alışta ve fark yokken cümle yoktur.

**G2 · Aynı faturayı iki kişinin düzenlemesi**
5. INV'de `versionOf(id)`: önce `invoiceRow(id)` (fatura bu arada silinmişse bugünkü 'bulunamadı' yanıtı AYNEN), sonra faturanın `updated_at`'i ile kendi evrakının (`cheques.invoice_id = id`, silinmemiş) `updated_at`'lerinin EN YENİSİ. `detail()` yanıtına `updatedAt: versionOf(row.id)` (listeye eklenmez).
6. Denetim ortak yardımcıyla: `assertRowVersion(body, { updatedAt: versionOf(id) }, { message: "Bu fatura siz bakarken değişti. Kartı yenileyip yeniden deneyin.", code: "invoice-stale" })`. Gövdede `updatedAt` yoksa denetim yoktur (yardımcı öyle çalışır).
7. Çağrı yerleri: `PUT` → `readJson`'dan SONRA, `writeDraft`'tan önce. `issueDraft` → başta ve `writeIssued`'dan hemen önce (arada EDM beklemesi var). `/edit` → `holdInvoice`'tan sonra, `confirmDraft`'tan ÖNCE, `try` içinde. Toplu kaydetme `updatedAt` göndermez, değişmez. :3636'daki taslak iletisi AYNEN kalır.
8. `confirmDraft`'ın 'EDM'de yok' temizliği (:4469 `clearE`) satırın `updated_at`'ini DEĞİŞTİRMEZ: `clearE`'ye seçenek eklenir, Durum Sorgula'nınki aynen kalır. Yoksa Kasa / stok sorusunu onaylayan kullanıcının ikinci gönderimi kendi kaydı yüzünden reddedilir (istemci aynı gövdeyi `withStockForce` ile yeniden yollar, HINV:2582).
9. HINV `startForm` (:662): Düzenle'de ve taslakta `form.updatedAt = belge.updatedAt`; Kopyala ve yeni belgede yok. `submitForm` (:2501) alanı yalnız PUT, `/issue` ve `/edit` gövdesine koyar. Ret cümlesi formdaki hata yerinde görünür; form kapanmaz, yazılanlar durur.

**G4 · Silinen / iptal edilen alışın fiyatı** — ilke: fiyat geçmişi, belge HİÇ YAZILMAMIŞ GİBİ yeniden yürütülür. Kuralı baş mimar 12.000'er rastgele dizide denedi: yalnız alışlarda (1–3'ü, her sırayla silinerek) kart ve her günün fiyatı hatasız.
10. `invoiceStock.restorePrice(itemId, { price, since })` (stock.mjs), silme bittikten sonra AYNI işlemde çağrılır; dönüş `{ from, to }` ya da `null`. `≈` = fark < 0,005.
   ```
   satırlar = stock_price_history WHERE item_id = ? AND changed_at >= since  ORDER BY changed_at, id
   alışlar  = ürünün KALAN alış girişleri: kind = 'in', reason = '', açılış / devir satırı değil → { an, fiyat }, an sırasıyla
              an: faturalıda faturanın issued_at'i, faturasızda hareketin created_at'i · fiyat: faturalıda amount / qty (4 hane; aynı belgede iki kalem → sonuncusu), faturasızda unit_price
   birlikte(satır, an): 0 ≤ satır.changed_at − an ≤ 5 sn ve arada bu ürünün başka bir alışı (kalan ya da silinen) yazılmamış
   başka(satır): kalan alışlardan biriyle birlikte
   ilkFiyat = satır varsa satırlar[0].old_price, yoksa kart      son = satır varsa sonuncunun new_price'ı, yoksa kart      (kart = bugünkü unit_price)

   (a) BAŞLANGIÇ v. Tablonun (bütün ürünler) MIN(changed_at) <= since + 5 sn ise (ilk satırı belgenin kendi öbür kalemi yazmış olabilir) ya da satırlar[0] since ile birlikteyse: satır yoksa ÇIK (belge fiyatı değiştirmemiş); v = ilkFiyat.
       Değilse belge fiyat geçmişinden eskidir: ilkFiyat ≉ price → ÇIK; since'ten ÖNCE yazılmış kalan alış yoksa ÇIK; v = onların en yenisinin fiyatı.
   (b) KENDİ SATIRLARI. satırlar[0] since ile birlikteyse kendisinin. Sonra sırayla: satır başka(…) ise — satırlar[0] kendisininse aramayı BİTİR, değilse o satırı atla;
       new_price ≈ price ve old_price ≉ new_price olan SON satır = s. s varsa: satırlar[0] kendisininse 0…s'nin hepsi, değilse yalnız s kendisinindir (ürün belgeye Düzenle ile sonradan eklenmiş).
   (c) OLAYLAR. Satırlar + since'ten sonra yazılmış, birlikte satırı OLMAYAN kalan alışlardan fiyatı o andaki ESKİ çizgiye ≈ olanlar (fiyatı aynı olduğu için satır düşürmemiş alış). Zaman sırası.
       eski çizgi(an) = ilkFiyat, changed_at <= an olan son satırın (değişmeden önceki) new_price'ı.
   (d) YÜRÜT. Satır: yeni = (kendisinin) ya da (eski ≈ yeni ve başka(satır) değil) ise v, değilse satırın new_price'ı; UPDATE old_price = v, new_price = yeni; v = yeni.
       Alış olayı: fiyatı ≉ v ise INSERT (v → fiyat, changed_at = alışın anı); v = fiyat.
   (e) KART. kart ≈ son ve kart ≉ v ise: önce YALNIZ UPDATE stock_items SET unit_price = v (updated_at'siz: tetikleyici satır düşürmez), sonra ayrı deyimle updated_at = now()
       (açık ürün kartının sürüm denetimi görsün); audit("stock.price.restored", itemId, { from, to, price, since }). kart ≉ son ise karta dokunulmaz, geçmiş yine düzeltilir.
   ```
   Satır silinmez; eskisi yenisine eşit kalan satır zararsızdır. Hesap saf bir işlevde (girdi satırlar + alışlar, çıktı yeni satırlar + kart) yazılır ki birim testi rastgele dizilerle koşsun (§6).
11. `reverseEffects` (INV:3850): `!edit && invoice.kind === "purchase"` iken `removeFor`'dan hemen SONRA mal kalemlerinin her ürünü için bir kez: `price` = `cardPriceOf` (:2413; aynı ürün iki kalemdeyse SONUNCUSU; ≤ 0 ise çağrılmaz), `since = invoice.issuedAt`. İptal, Sil, toplu iptal ve toplu silme buradan geçer; o yolların kendisi ve belge sırası DEĞİŞMEZ (kural sıradan bağımsızdır).
12. Düzenle: `editedCardPrice` AYNEN. `writeIssued`'da alış düzenlenirken eski kalemlerde olup yenilerde OLMAYAN ürün için, yeni hareketler yazıldıktan sonra aynı çağrı (`since` = belgenin değişmeyen `issued_at`'i; hareketin `created_at`'i Düzenle'de yenilendiği için KULLANILMAZ).
13. Stok hareketi silme (:601): silinen satır alış girişi ve `unitPrice > 0` ise `DELETE`'ten sonra aynı çağrı (`price = previous.unitPrice`, `since = previous.createdAt`), yalnız `stock.manage` yetkisi olanda (yazan :490 ile aynı koşul). Fiyat değiştiyse Silinenler kaydının `payload`'una `cardPrice: { from: silinen fiyat, to: dönülen fiyat }` eklenir.
14. `restoreMove` (:868): `payload.cardPrice` varsa ve kart hâlâ ≈ `to` ise `from` olağan fiyat değişikliği olarak (updated_at ile) yeniden yazılır. Silinen fatura 'İptal Edildi' olarak döner (etkisiz) → fiyat YAZILMAZ.

**G5 · Vade tarihi izler**
15. `form.pay.dueAuto` = programın koyduğu gün sayısı (0 = yok). `dueOf(form)`: `dueFollows` → fatura tarihi; `dueAuto` > 0 → fatura tarihi + `dueAuto` gün (tarih tam değilse boş); değilse `form.pay.dueDate`. `calcOnce` (:1956): `if (form.pay.dueAuto || !dueOf(form)) form.pay.dueAuto = calc.dueDays || 0;` (`dueFollows` iken dokunulmaz). Cari değişince yeni carinin günü kendiliğinden gelir; kutu ancak carinin DE ayarların DA Vade Günü yoksa boşalır.
16. Vade kutusuna elle yazılınca (:2131; boşaltma dahil) `dueAuto = 0` ve `dueFollows = false`; boşaltılan kutuyu sonraki hesap bugünkü gibi yeniden doldurur.
17. 'İlk Vade': program doldurduysa `installments.firstAuto = true` ve değer tarihten yeniden hesaplanır; elle yazılınca `false`. Hesap tek yardımcıda (`firstDueOf(form)`); `restHtml` (:1751), `payBody` (:1885) ve :2201 onu kullanır. Düzenle ve kayıtlı taslak açılışında iki işaret de YOKTUR: kayıtlı vade durur.

**G6 · Çekin yazısı**
18. cheques.mjs'te `renameNotes(previous, next)`; PUT'ta `coreChange` DEĞİLSE ve no / banka / vade değiştiyse, `UPDATE cheques`'ten sonra aynı işlemde. (1) ve (2) satırlarının her biri için dört başlıkta (receive, issue, endorse, bounce) eski = `noteFor(previous, kind)`, yeni = `noteFor(next, kind)`: satır eskiye EŞİTSE ya da `eski + " · "` ile BAŞLIYORSA o parça yenisiyle değişir, kalan ek (fatura numarası, kullanıcının notu) durur, toplam 300 karakterde kesilir; değilse dokunulmaz.
19. (3) `fin_events`: `describe`'ın orta parçası (`Çek No … · banka · vade …`) eski bilgilerle kurulur, açıklamada ` · ` sınırları arasında birebir geçiyorsa yenisiyle değişir. Biçim cheques.mjs'te kurulur (collections.mjs dosya alanı dışında).
20. Yalnız `note` / `description` yazılır; `updated_at`, `created_at`, tutar, tarih, sıra değişmez. Kilitli dönemdeki satırın yazısı da değişir: açıklama kilit izinde yoktur (`S/lib/integrity-scope.mjs:52–66`; emsal `renumberNotes` INV:5205), Mutabakat uyarısı doğmaz. Etkilenen cari ve kart kimlikleri `touched`'a eklenir (açık ekranlar yenilensin). `test/bank-post-izinli.json`'a `renameNotes` satırı (`tur: "bag"`, tablolar `account_entries`, `plan_entries`, `fin_events`).

**G7 · İadenin yalnız açıklaması**
21. Stok (:588–589): `previous` ve `input` ikisi de `reason = return`, `pay = account` ve miktar, birim fiyat, tutar, tarih, cari AYNIYSA iki çağrı da yapılmaz; harekete bağlı kesim izi (`audit_events` 'stock.return.cuts') olduğu gibi kalır.
22. Fatura: `editInvoice`'ta `paymentInput` çağrısı (:1348) `reverseEffects`'ten sonra, `undoReturnCuts`'tan ÖNCEYE alınır (denetlendi: taksit kartı okumaz). `sameReturn` BİR KEZ orada, kalemler silinmeden okunmuş `before` ile hesaplanır ve `writeIssued`'a bayrak olarak verilir (orada yeniden karşılaştırılmaz: eski kalemler silinmiştir). Koşul: satıştan iade; asıl fatura, tarih, cari, ödenecek tutar aynı; kalemler TEK TEK aynı (asıl kalem / ürün, miktar, birim fiyat, iskonto, KDV; satır sırası önemsiz, sayı eşit); peşin geri ödeme yalnız TOPLAMLA karşılaştırılır (para farkı < 0,005).
23. Bayrak doğruysa `undoReturnCuts` (:1346), `retarget` (:3742) ve `captureArchivedHeld` (:3744) ÇAĞRILMAZ; eski `payment_json`'dan `lockAwareReturn, coverCuts, coverCutItems, ownCutItems, keptCovers, keptCoverItems, keptCut, keptSplits, heldCutItems` alanlarından var olanlar yeni `payment_json`'a AYNEN konur. Tek koşul bile değişmişse bugünkü yol AYNEN.

**G8 · Banka özet tablosu**
24. money-lines.mjs:704 'fee' sorgusunun `WHERE` sonuna ` AND COALESCE(fo.type, fe.type) <> 'pos_settlement'`. Ters kayıt aynı koşulla kapsanır. Başka satır değişmez.

**G9 · Açılıştan önceki tarih**
25. hof-bank.js'te `beforeOpening(account, date, { out, listed, linked, own })` → tarih tam ve hesabın `openingDate`'inden KÜÇÜKSE cümle, değilse `""`; `HOF.bank`'ta dışa verilir. Baş: kartta "Kartın açılış tarihi 24.11.2026. Bu tarihten önceki ödeme karta yazılmaz; …", hesapta "Hesabın açılış tarihi 01.12.2026. Bu tarihten önceki tahsilat hesaba yazılmaz; …" (çıkışta 'ödeme', girişte 'tahsilat'). Son, sunucunun yapacağına göre:
   - satırın önceden hesabı varsa (`linked`: düzeltme formunda `value` dolu ve `recorded !== false`; Faturayı Düzenle'de kayıtlı peşin satır) ya da tek hesap satırında `value` doluysa (`own`: verilen çekin kendi hesabı): "…; tarihi düzeltin." (kayıt 409 alır);
   - yoksa, kutuda liste varsa ve bir hesap SEÇİLİYSE (kendiliğinden seçili gelen dahil; ölçü elle seçmek değildir): "…; listeden “Hesapsız (Açılıştan Önce)” seçin." — adı ekrandakiyle birebir (kayıt 409 alır);
   - yoksa (tek hesap, yeni satır): "…; Banka › Hesabı Atanmamış Eski Hareketler'de görünür."
26. Cümle ayrı işlevde (`syncOpening(form, setup)`) yazılır ve `syncBalances`'ın bakiye yetkisi olmayınca döndüğü ilk satırdan ÖNCE çağrılır; tarih değişince bakiye isteği BEKLENMEDEN de çağrılır (yetkisiz kullanıcı ve ağ hatası). Yöntem kutusu olan formlarda geçerlidir (Kasa ↔ Banka transferi hariç). Cümle varken 'İşlemden Sonra' satırı ve tek hesap bilgi satırı (`[data-bank-single]`) gizlenir, yerine `<small class="hof-bank-pick-note" data-bank-before="hesapsiz">` (409 alacak hâllerde değer `sec`) konur. Tarih, yöntem ya da hesap değişince yenilenir; açılış günü ve sonrasında eski hâline döner. `data-bank-before` belirip kaybolunca forma bir kez `change` gönderilir (sonsuz döngü olmadan) ki üstteki açıklama tazelensin (bkz. 13).
27. Fatura formunun peşin satırı (HINV:1456, :1528–1566) aynı yardımcıyı kullanır; fatura tarihi değişince yenilenir (`reloadInvoiceBalances` :1560 bakiye yetkisi yokken döner: cümle ondan önce). Kayıt kuralı, 409 ve sunucu AYNEN.

**G10 · Beş küçük düzeltme**
28. Mahsup edilmiş fatura (INV ~1265, `editInvoice`): yazmadan önce faturanın `invoice_offsets` toplamı (iki yön; koşul INV:3937'deki) yeni TL tutarını aşıyorsa ya da mahsup varken cari değişiyorsa 409: "Bu faturanın 338,80 TL'si mahsup edilmiş; tutarı 300,00 TL'ye düşürülemez. Önce fatura kartındaki Bu Faturayı Kapatanlar'da mahsubu Kaldır ile kaldırın, sonra faturayı düzeltin." (cari değişiminde "…; carisi değiştirilemez. Önce …"). Ret bugün de var, yalnız cümle açıklaşır.
29. Kuruş altı birim fiyat: fatura kartı (HINV:2763), gelen belge ön izlemesi (:4053), stok listesi ve kartı (`C/hof-stock.js:182, :206, :215`) Birim Fiyat'ı var olan `priceText` ile yazar (en az 2, en çok 4 hane: ₺0,0745); stok kartı PDF'i ve stok Excel'i (stock.mjs:302, :647) aynı biçimle. Tutar ve toplamlar AYNEN. Faturadan gelen stok hareketinin birim fiyatı kayıtta 2 hanedir (INV ~:3668 `roundMoney`; kilit izinde olduğu için kayıt DEĞİŞMEZ): kartın hareket satırında ve PDF'te 0,07 kalır (BİLİNEN SINIR); Stok › Giriş ile girilen 0,0745 orada da dört haneyle görünür.
30. Taslak kartı (HINV:2840, Vade :2821): `doc.payment` doluysa "Peşin ödeme yok." yerine "Taslakta girilen ödeme: Nakit 500,00 TL · 1 senet 700,00 TL (vade 10.01.2027). Kaydedilince işlenir."; Vade satırı taslakta `doc.payment.dueDate`'ten. Boş taslakta bugünkü cümle.
31. Kartın "2 iade" sayısı (HINV:2805) `status !== "cancelled"` olanlardan; alttaki İadeler listesi AYNEN.
32. Çek / senet satırında vade boşsa (HINV:2542'deki `badCheque`'in yanı; taslakta aranmaz) onaydan ÖNCE: "1. evrakın (çek) vadesi yazılmadı. Vade Tarihi'ni girin ya da satırı × ile silin.", odak o kutuya.

**G3 · Taksitli faturanın tutarı düzeltilince (en son)**
33. (a) `editInvoice`, `reverseEffects`'ten ÖNCE faturanın eski kartını (kapalıysa da) okur: `ref_no, name, note, phone, group_id, subgroup_id, case_key, case_source, case_title`. Aynı caride kart yeniden kuruluyorsa `createForAccount`'a `{ ...doc.account, phone, groupId, subgroupId, caseKey, caseSource, caseTitle }`, `refNo`, `name` ve `note` bunlarla verilir. Not: eski not programın yazdığı metinse (belge adı + eski numara ya da '(gönderilecek)') yeni `what`; değilse kullanıcının notu AYNEN (boşaltılmışsa boş). Ad: carinin adıyla aynıysa yeni ad, değilse elle verilen. Cari değiştiyse hiçbiri taşınmaz.
34. (b) Kart KORUNUR ve fark son taksite yazılır, şu koşulların hepsi varsa: kart korunabilir (`keepPlan`); cari, taksit sayısı, ilk vade ve aralık aynı; kartın toplamı faturanın kayıtlı kalanına (`payment_json.rest`) eşit (başka kayıt kartı kesmemiş); kayıtlı taksitler `plans().validDistribution({ count, firstDue, everyMonths }, eski toplam)` sonucundan (vade, tutar, boş açıklama) FARKLI, yani elle dokunulmuş; hiçbir taksitin vadesi yeni fatura tarihinden önce değil. Tutar arttıysa `plans().growForInvoice(user, planId, fark, yeni kalan, "Fatura düzenlendi <no>")` (son taksite), azaldıysa `plans().shrinkTail(user, planId, fark, "Fatura düzenlendi <no>")` (sondan geriye). Tarih değiştiyse kartın `registered_on`'u yeni fatura tarihi olur. Kart korunup değişince kimliği `touched.plans`'a eklenir (bugünkü 'kart aynı' dalı eklemiyor; öbür kullanıcının açık kartı yenilensin) ve faturanın `plan_id`'si aynı karta yazılır. Koşullardan biri yoksa (elle dokunulmamış kart dahil) bugünkü yol AYNEN: `samePlanShape` ise kart olduğu gibi, değilse yeni plan + (a). `S/routes/plans.mjs`'e ekleme GEREKMEZ.

## 4 DOKUNULMAZ
- İptal / Sil yolunun denetimleri, ters kayıt, KDV dönemi (`fatura-1`); `hof-accounts.js`, `hof-cheques.js`, `hof-promises.js`, `hof-ui.css` (`go-ekran`); `hof-workspace.js` (`kucuk-e`); `accounts.mjs` (`go-sunucu`); `plans.mjs` (`para-1`); `S/lib/devir/` (`para-1`; G4 devrin okuyucusuna dokunmaz, okuduğu geçmişi düzeltir).
- Kaydedilmiş satışın maliyeti, kilitli yılın değerlemesi, bakiyeler, KDV; düzeltilen banka fişinin ters kaydıyla toplama girmesi; açılıştan önceki kaydın hesapsız yazılması; tahsilat kutusunun tutarı (`doc.open`).
- Bakılan kararlar (çelişki yok): S246 = B, S249 = A, S235 = B, S234, S237, S238 = A, karar (4) / C7B §20.4–20.5 (S-255-11 daralttı), S236 = A, S-D4B1-1 = A (K'deki kart fiyatı; S-255-18 daralttı), S230 = A, S118 = B, S-KTAH-1 = A (Alacak Yaz faturayı kendiliğinden kapatmaz), UX18, banka planı §3.5, §3.8, §8.4, §10.3, S12, 2.5.0 birleşik tur 4 (bkz. 9 G2), BM-255-GUNLUK.

## 5 KABUL HÜCRELERİ
Bugün = 08.12.2026 (sahte saat, her yazımda ilerler), KDV dahil fiyat, aksi yazılmadıkça. G4 hücrelerinin bütün fiyatları KDV HARİÇTİR (`pricesIncludeVat: false`): kartın Alış Fiyatı KDV'siz birim maliyettir.
| No | Adım | Beklenen | Hangi yanlış kod ne verirdi |
|---|---|---|---|
| G1-1 | İki POS (tek çekim %2,5; 3 taksit %3,5); 300,00 faturada + Tahsilat Ekle → POS, ikinci POS, tek çekim | kayıt o POS'ta, komisyon 7,50; fatura kapanır | seçim yok: 400 "POS seçin…" |
| G1-2 | Aynı, 3 taksit, Provizyon 445566, son 4 hane 1234 | komisyon 10,50; üç bilgi kayıtta; valör üç ayrı gün | taksit düşerse 7,50 |
| G1-3 | 1.840,00, tek POS %3,40 | "…POS'una yazılır." görünür; komisyon 62,56, net 1.777,44 | oran tabandan değilse farklı |
| G1-4 | DEĞİŞMEZ: aynı formdan Nakit 100, Havale 100 (iki banka, ikincisi); alışta Kredi Kartı 250 | hesap ve kart seçilen; borç / alacak aynı | gövde değişince hesapsız |
| G1-5 | Aynı form Takvim'den ve SMM'den | POS kutusu orada da var | — |
| G1-6 | 400,00 fatura, 100,00 Alacak Yaz; fatura kartı → + Tahsilat Ekle | kutu 400,00; "Müşterinin borcu 300,00 TL, 100,00 TL'yi Mahsup Et ile bu faturadan düşebilirsiniz."; yol POS / Havale yapılınca cümle durur | kutuyu 300 yapan kod · cümleyi yalnız intro'ya yazan kod yol değişince düşürür |
| G1-7 | 400,00 ve 250,00 iki fatura, 100,00 Alacak Yaz; 400'lük kart · 400,00 fatura, müşteriden 150,00 açık alış · 400,00 fatura, 500,00 Alacak Yaz | cümle yok (borç 550) · "borcu 250,00 TL, 150,00 TL'yi" · "borcu yok, 400,00 TL'yi" | toplamı sınırlamayan kod 500,00 der |
| G1-8 | DEĞİŞMEZ: 400,00 fatura, 100,00 serbest tahsilat · alış faturası · `accounts.view` yetkisi olmayan kullanıcı | kutu 300,00, cümle yok · cümle yok · yanıtta `payHint` null | — |
| G2-1 | 500 TL fatura iki pencerede açık; 1. kişi 640 yapar; 2. kişi yalnız not yazıp kaydeder | 409 + cümle; borç 640; ikinci formda not durur; yeniden açıp kaydedince 640 + not | denetim yoksa 500 |
| G2-2 | 1.250,00 taslak; 1. kişi 1.375,00 yapar; 2. kişi PUT, sonra Kaydet (`/issue`) | ikisi de 409; taslak 1.375,00, numara verilmemiş | yalnız `/edit` korunursa 1.250,00 |
| G2-3 | DEĞİŞMEZ: form açıkken faturaya 100 tahsilat, mahsup, Kapatılacak Fatura ile çek bağlanır; sonra Düzenle | 200 | bağ değişikliği sayılırsa haksız 409 |
| G2-4 | DEĞİŞMEZ: `updatedAt`'siz üç istek; toplu kaydetme; Kopyala'dan yeni belge | 200 | — |
| G2-5 | Portal taslağı EDM'de yok (sahte servis); Düzenle | tek seferde 200 | denetim `confirmDraft`'tan sonraysa 409 |
| G2-6 | G2-5 + düzenleme Kasa'yı ya da stoğu eksiye düşürür; "Yine de Kaydet" | ikinci istek de 200 | damgayı değiştiren temizlik 409 verir |
| G2-7 | Fatura formu açıkken faturanın kendi çekinin vadesi kartından 15.12 → 30.12 yapılır; formda yalnız not yazılıp kaydedilir | 409; çekin vadesi 30.12 kalır | yalnız fatura satırına bakan kod vadeyi 15.12'ye çevirir |
| G4-1 | 21 Adet, 99,10; alış 6 × 971; İptal Et · ayrı veride Sil | 99,10; değer 2.081,10 | bugün 971 / 20.391,00 |
| G4-2 | 17 Adet, 43,25; alış 8 × 512,50; Sil; sonra 3 satış | 43,25; 735,25; satış maliyeti 129,75 | 8.712,50; maliyet 1.537,50 |
| G4-3 | Kart 43,25 → önce alış 61,40, sonra yanlış 512,50; yanlış silinir | 61,40 | ilk fiyata dönen kod 43,25 |
| G4-4 | Yanlış 512,50; sonra alış 47,80; yanlış silinir | 47,80 kalır | koşulsuz dönen kod 43,25 |
| G4-5 | Yanlış 512,50; Düzenle ile 498,00, sonra 505,00; Sil | 43,25 | son satırı okuyan kod 512,50 ya da 498,00 |
| G4-6 | İki kalemli alıştan yanlış ürün Düzenle ile çıkarılır; öbür ürün fiyatı aynı | çıkan 43,25; kalan kendi fiyatında | hareketin `created_at`'ini kullanan kod 512,50 |
| G4-7 | Stok › Giriş 8 × 512,50 silinir; Silinenler'den geri yüklenir | 43,25 → 512,50; araya elle 50,00 girilmişse geri yüklemede 50,00 | — |
| G4-8 | İki yanlış alış toplu silinir: önce yazılan 512,50 (belge 07.12), sonra yazılan 530,00 (belge 01.12) | 43,25; değer 735,25 | belge tarihi sırasıyla silinir: 512,50 kalır |
| G4-9 | Yanlış fatura silinir, Silinenler'den geri yüklenir | 'İptal Edildi', fiyat 43,25 | fiyatı yazan kod 512,50 |
| G4-10 | Aynı alış iki kez girilmiş (8 × 512,50); önce ESKİSİ silinir · sonra yenisi | 512,50 kalır · 43,25 | satır düşürmeyen ikinciyi görmeyen kod 512,50 |
| G4-11 | 21 Adet 99,10 (faturasız); 28.12 alış 6 × 971; 05.01.2027'de iptal; Aralık KDV Mahsubu; yıl sonu devri | kart 99,10; yeni yılın açılışı 2.081,10 | yalnız kartı düzelten kod 20.391,00 |
| G4-12 | Sorunun örneği: 20 × 100,00; 28.12 alış 1 × 1.000; 05.01'de iptal; KDV Mahsubu; devir | açılış 2.000,00 | bugün 20.000,00 |
| G4-13 | G4-11 + iptalden önce 03.01.2027 tarihli alış 120,00 | kart 120,00; açılış 2.081,10 | ilk satırı düzeltmeyen kod 20.391,00 |
| G4-14 | Kart 43,25; eski faturada bu ürün yok (içindeki öbür ürün kendi kart fiyatını değiştirmiş); başka alış 61,40; ürün eski faturaya Düzenle ile 512,50'den eklenir; fatura silinir | 61,40 | belgenin ilk anından okuyan kod 43,25; tablonun ilk satırını belgeden birkaç ms sonra görüp 'geçmişten eski' sayan kod 512,50 |
| G4-15 | Alış iskontolu: 10 × 100,00 %20 (kart 80,00) · aynı ürün iki kalemde 500,00 ve 520,00 (kart 520,00); silinir | 43,25 · 43,25 | liste fiyatına bakan kod 80,00 · ilk kaleme bakan kod 520,00 |
| G4-16 | Stok › Giriş 512,50; hareket Düzelt ile 51,25 yapılır (kart 512,50 kalır); hareket silinir | 43,25 | fiyatı hareketten arayan kod 512,50 |
| G4-17 | Eski belge (fiyat geçmişi boşken yazılmış 512,50, ondan önce alış 61,40; sonra 530,00'lık alış girilip silinmiş); eski belge silinir · kalan alış yok | 61,40 · fiyat değişmez | ilk satırı "belgenin" sayan kod 512,50 |
| G5-1 | Vade günü 12; tutar girilir (vade 20.12), tarih 10.11 | 22.11.2026; kayıtta da | bugün 20.12 |
| G5-2 | Alış, vade günü 30: 01.12 → 31.12; tarih 05.11 | 05.12.2026 | 31.12 |
| G5-3 | Cari değişir: 12 gün → 30 gün → vade günü yok (tarih 10.11, ayarlarda da yok) | 22.11 → 10.12 → boş | ilk carininki kalırsa 22.11 |
| G5-4 | Elle 15.01.2027 yazılır; tarih ve cari değişir | 15.01.2027 | hep tarih izleyen kod |
| G5-5 | Taksitlendir: 08.12 → 08.01.2027; tarih 10.11 · elle 25.01.2027 yazılmışsa | 10.12.2026 · 25.01.2027 | bugün 08.01.2027 |
| G5-6 | DEĞİŞMEZ: kayıtlı faturada tarih değişir (vadesi ayrı) · vadesi fatura tarihiyle aynı olan (2.5.4) | kayıtlı vade · yeni tarih | — |
| G5-7 | Ayarlarda varsayılan Vade Günü 15, cari günsüz; tarih 10.11 | 25.11.2026 | yalnız cariye bakan kod boş |
| G6-1 | Çek 400,40, Akbank Kızılay, vade 17.02.2027, no boş; vade 19.02.2027, no AK-900 | "Çek alındı · No AK-900 · Akbank Kızılay · vade 19.02.2027" cari ekstresinde, faturadaki çekte "… · <fatura no>" ekiyle ve 'Bu Faturayı Kapatanlar'da | ek düşerse numara kaybolur |
| G6-2 | Senet SN-70, 1.275,00, taksite sayılmış; vade 09.03 → 19.03.2027 | cari ve kart satırı "Senet alındı · No SN-70 · vade 19.03.2027" | yalnız cariyi yazan kod kartta 09.03 |
| G6-3 | Ciro edilmiş, karşılıksız ve tahsile verilmiş çekte no / banka düzeltilir | bütün satırlar yeni bilgiyle; kullanıcının notu durur | — |
| G6-4 | Kilitli dönemdeki çekin vadesi; elle değiştirilmiş yazı | yazı yenilenir, Mutabakat temiz · elle yazılan durur | — |
| G6-5 | DEĞİŞMEZ: tutar, tarih, `created_at`, satır sırası, bakiye | birebir | sil-yaz yapan kod sırayı bozar |
| G7-1 | Stok: 900 = 3 × 300 (16.09, 16.10, 16.11), 29.08'de 1 iade, iade yazıldıktan SONRA 18.09'da 150; iadenin açıklaması | 16.09 300 (150 kaldı) · 16.11 300 | bugün 16.09 300 · 16.10 150 · 16.11 150 |
| G7-2 | İade faturası (150'lik tahsilattan önce yazılmış), Mevcut Borç kartı, aynı sayılar | 16.10 300 (150 kaldı) · 16.11 300; bakiye ve Gecikmiş 450 | bugün 16.09 150 · 16.10 150 · 16.11 300 |
| G7-3 | Kendi kartlı 1.200 = 4 × 300 (10.10–10.01), 300 iade, 12.11'de 100; açıklama | önceki taksitler birebir: 10.11 300 (200 kaldı) · 10.12 300 · 10.01 300 | 10.10 100 · 10.11 200 · … |
| G7-4 | G7-2'den sonra iade iptal edilir | düzeltilmemiş iadenin iptaliyle aynı taksitler | kesim kaydını taşımayan kod son taksite yığar |
| G7-5 | DEĞİŞMEZ: miktar 1 → 2; fiyat, tarih, cari değişir; 31.10 kilidinden sonra açıklama; toplamı aynı ama 1 × 300 yerine 2 × 150 | bugünkü sonuçlar (eski kodla karşılaştır) | yalnız toplama bakan kod son örnekte 'aynı' der |
| G7-6 | Arşivdeki faturaya yazılmış ve kilit varken yazılmış iadede yalnız açıklama; sonra kilit kalkar | hiç düzeltilmemiş ikiziyle aynı taksitler | işaretini taşımayan kod kartı yeniden böler |
| G8-1 | POS 1.840,00 %3,40, valör günü | Giriş 0 · Çıkış 0 · Tr. Giriş 1.777,44 · Tr. Çıkış 0 | bugün 0 / 62,56 / 1.777,44 / −62,56 |
| G8-2 | + bankalar arası 500, ücret 12,60 | 0 / 12,60 / 2.277,44 / 500,00 | bütün gideri atan kod 0 / 0 / … |
| G8-3 | 1.200,00, 3 taksit %3,5; iki geçiş görülmüş ay | geçiş 386,00; Tr. Giriş 772,00, Çıkış 0 | 28,00 çıkış |
| G8-4 | Geçişin ters kaydı aynı gün | Giriş 0, Çıkış 0; iki transfer sütunu eşit, fark 0 | yalnız asıl türe bakan kod Giriş 62,56 |
| G8-5 | DEĞİŞMEZ: Faiz 200 → Düzelt 210 | Giriş 410, Çıkış 200 | — |
| G9-1 | Kart açılışı 24.11.2026; 20.11 tarihli 12,34 ödeme (cari formu ve faturadan) | kart cümlesi (… Eski Hareketler'de görünür); 'İşlemden Sonra' ve "…yazılır." yok; kayıt Hesabı Atanmamış Eski Hareketler'de | — |
| G9-2 | Tarih 24.11 yapılır · yeniden 23.11 | eski satır döner · cümle gelir | `<=` kullanan kod açılış gününde de yazar |
| G9-3 | Havale: açılış 01.12.2026, 25.11 tarihli 100 tahsilat | hesap cümlesi, 'tahsilat' | — |
| G9-4 | Açılış 07.12.2026, 02.12 tarihli 12,34; iki kart, biri elle seçili · iki banka, varsayılan kendiliğinden seçili | "…listeden … seçin."; kaydedince 409 AYNEN | yalnız elle seçime bakan kod ikincide 'görünür' der |
| G9-5 | Fatura formunda peşin kart / havale satırı, fatura tarihi açılıştan önce | aynı cümle | — |
| G9-6 | G9-1 ve G9-3, Banka ve Kasa Görüntüleme yetkisi OLMAYAN kullanıcıyla | cümle yine görünür | cümleyi bakiye satırına bağlayan kod hiç yazmaz |
| G9-7 | Hesaba bağlı ödemeyi Düzelt: tarih açılıştan önceye · verilen çekin (kendi hesabı var) Ödeme Yap'ında aynı | "…; tarihi düzeltin."; kaydedince 409 AYNEN | 'görünür' diyen kod yanlış söz verir |
| G10-1 | 400,00 satış, 338,80 mahsup; 300,00'a düşür · carisini değiştir | 409, cümle "338,80 TL'si mahsup edilmiş" · 409, "carisi değiştirilemez"; 350,00 yapılınca 200 | bugün genel denetim iletisi |
| G10-2 | Birim fiyat 0,0745: fatura kartı, stok listesi, stok kartının Birim Fiyat göstergesi ve stok Excel'i FATURADAN; stok kartının hareket satırı ve PDF'i Stok › Giriş ile girilmiş 0,0745'ten | hepsinde "0,0745"; tutarlar 2 hane | "0,07" |
| G10-3 | Taslak: Nakit 500, senet 700 (vade 10.01.2027) · boş taslak | cümle · "Peşin ödeme yok." | — |
| G10-4 | İki iade, biri iptal | "1 iade" | 2 iade |
| G10-5 | Çek satırı tutarlı, vadesiz; Kaydet · Taslağı Kaydet | onay penceresi AÇILMADAN cümle, odak vade kutusunda · taslak kaydedilir | bugün önce onay sorar |
| G3-1 | 900 = 12.12, 12.01, 12.02; kart notu 'kefil: Ali', grup, telefon, kart no; tutar 960 | dördü de yeni karta taşınır | bugün hepsi gider |
| G3-2 | G3-1 + 2. taksit 25.01.2027 'söz verdi'; 960 · 840 · 500 | 960'ta 300, 300 (25.01, söz verdi), 360 · 840'ta 300, 300 (25.01), 240 · 500'de 300, 200 (25.01) | eşit bölen kod 320 × 3, 280 × 3 |
| G3-3 | 681,45 / 4; 2. taksit 120,36 03.01.2027 'maaş gününde', 4. 220,37; 693,00 · 654,50 | 693,00'ta 170,36, 120,36 (03.01), 170,36, 231,92 · 654,50'de son taksit 193,42, öbürleri aynı | farkı ilk taksite yazan kod 181,91, … |
| G3-4 | DEĞİŞMEZ: dokunulmamış 900 → 960, 600; yalnız not; tahsilat var; sayı ya da cari değişti | 320 × 3, 200 × 3; kart aynen; 409; yeni plan | — |
| G3-5 | G3-2'nin kartı; tutar 960 VE tarih 08.12 → 05.12 · tarih 15.12 (ilk vade 12.12 ondan önce) | 300, 300 (25.01), 360 ve Kayıt Tarihi 05.12 · bugünkü yol AYNEN (eski kodla karşılaştır) | tarihi görünce hep yeni plan kuran kod 320 × 3 |

## 6 TESTLER
- Yeni: `test/gunluk-255.test.mjs` (G2, G3, G4, G6, G7, G8, G10-1 ve G1'in API gövdesi + `payHint`), `test/e2e/senaryo-gunluk-255.mjs` (G1, G2 iki kullanıcı, G5, G9, G10, G4-1 ve G6-1 ekrandan). ci.yml satırını ana oturum ekler. Sahte saat İLERLETİLİR (donuk saatte iki kaydın `updated_at`'i aynı kalır, fiyat geçmişine satır düşmez); `HUKUK_LICENSE_URL=http://127.0.0.1:9`; satır bölme `/\r?\n/`; her yeni hücre eski kodda kırmızı görülür, iletisi okunur (DEĞİŞMEZ hücreleri iki kodda da yeşildir).
- G4'ün rastgele dizi testi: tek ürün, 2–6 alış (tohumlu, birbirinden farklı fiyatlar), 1–3'ü rastgele sırayla silinir; beklenen = silinenler hiç yazılmadan baştan yürütülen ikiz. Karşılaştırılan: kart fiyatı ve her iki yazım arasındaki gün için "K'den sonraki ilk satırın `old_price`'ı". En az 2.000 dizi, fark 0 (saf işlevle, veri tabansız; < 5 sn). Aynı test eski kodda (geri alma yok) kırmızıdır.
- Beklentisi değişen: `test/e2e/senaryo-dokunmadan-para.mjs:740` `yenidenBoluyor` ve :748'deki `bilinen` SİLİNİR (G7). `senaryo-dokunmadan-fatura.mjs`'in İKİ adımında (~:475 "çek kartında düzeltilmiş vade…" ve ~:512 "verilen çekin hesabı ve vadesi çek kartında düzeltilmiş") `account_entries.note` deseni ve `closers` deseni kalkar (yazı artık çek düzeltilirken yenilenir), `payment_json` desenleri kalır (G6). `test/bank-post-izinli.json` (madde 20). Başkasını bulmak için: `git grep -nE "payDoc|Tahsilat Ekle|stock_price_history|İşlemden Sonra|data-bank-single|vade [0-9]{2}\.|S24[69]|samePlanShape|stock\.return\.cuts|Peşin ödeme yok" -- test`.
- Dar liste (`test/<ad>.test.mjs`): `ux18-cek-fatura-244 takvim-pil-kaynak fatura-215 fatura-217 ertelenen-224 numara-silinen-244 banka-230-46-iade-iptal supheli-240-k4-iptal ebelge-244-yerel-iptal izt4-s255-bagli-odeme-250 s229-acik-fatura-kart-payi-250 izt-izleyen-tur-250 izt2-izleyen-tur-250 izt3-stok-iade-canli-250 dkfix-s234-kapali-kart-250 c7b-tur3-kart-250 ud4586e-kilit-kaydi-252 p1-komsu-hucre-253 p1-goc68-253 p1-iade-kesim-kaydi-253 p1-devirli-253 p0-kilit-artimli-253 duzenle-korunur-254 devir-d4a6-stok-degeri devir-d4a6-v251-zincir devir-d4c3-g t3hiz-esdegerlik-250 banka-210-raporlar banka-210-hiz-esdegerlik banka-210-transfer banka-210-post-statik banka-220-bakiye banka-220-pos-valor banka-220-pos-kabul banka-220-pos-iz3 pos-komisyon-satis-gunu-250 banka-210-gg3-eski-satir banka-210-yargic` + kaynak tarayıcılar `lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci yetki-gorunurluk form-izolasyon` + `npm run test:guvenilirlik` ve mutabakat testleri (bir kez, sonda).
  Ekran: `senaryo-gunluk-255`, `senaryo-dokunmadan-fatura`, `senaryo-dokunmadan-para`, `senaryo-pos-220`, `senaryo-tahsile-ver-220`, `senaryo-pos-kart-249`, `senaryo-banka-210`, `senaryo-banka-210b`, `senaryo-banka-220`, `senaryo-banka-rapor-243`, `senaryo-ux18-244`, `senaryo-kayit-tahsilat-244`, `senaryo-pil-karti-245`, `senaryo-izt-250`, `senaryo-izt2-250`, `senaryo-izt4-250`, `senaryo-g1-kart-253`.

## 7 KOMŞULAR
`git grep -nE "attachPicker|accountBody|reverseEffects|invoiceStock\.(add|removeFor)|unit_price = |stock_price_history|dueOf\(|dueFollows|firstDue|noteFor\(|undoReturnCuts|trimReturn|retarget\(|\.flows\(|removeForInvoice|createForAccount|clearE\(|offsetCandidates|ledgerBalanceMinor" -- server client/assets`
- G4: `unit_price` yazan öbür yollar (ürün kartı, Excel, Stok › Giriş) değişmez, olağan satır düşürür. Fiyat geçmişinin TEK okuyucusu devirdir (`plan-reader.mjs` `cutPricesOf`; arşiv kartı da oradan) — geçmiş bu yüzden düzeltilir. Faturalı alışı KALAN üründe devir ağırlıklı ortalamayı kullanır: Ocak'ta Düzenle ile düzeltilmiş Aralık alışı bugün de doğru geçer (denendi, 2.100,00).
- G9: seçiciyi kullanan bütün formlar (cari, taksit, stok, çek, kayıt) aynı cümleyi alır; Kasa ↔ Banka transferi hariç.
- G6: faturanın Düzenle'si evrak satırını zaten yeni bilgiyle yeniden yazar; iki yol aynı metni vermeli.

## 8 KILAVUZA GİRECEK CÜMLE
- "Faturanın tahsilatını POS ile almak için fatura kartında **+ Tahsilat Ekle** → **POS**: POS'u ve taksit sayısını seçin."
- "**Bu fatura siz bakarken değişti** yazarsa faturayı başka biri düzeltmiştir: kartı yeniden açın, son hâlini görüp düzeltmenizi yazın."

## 9 BİLİNEN SINIRLAR
- G2: form açıkken başkası Durum Sorgula yaparsa, e-Belge gönderimi denenip başarısız olursa ya da kaydın yanıtı bağlantı kopup kaybolursa ikinci kayıt da bu uyarıyı alır; kart yeniden açılınca düzelir. Ürün kartı ve taksitte 'yanıtı kopan kendi kaydı 409 almaz' (`sameFields`, 2.5.0 birleşik tur 4); faturada alanların tamamını (kalem, ödeme, evrak) karşılaştırmak gerekirdi, alınmadı.
- G4: (1) fiyatı ürün kartından elle yine silinen belgenin fiyatına getirilmiş kart da geri alınır; (2) yanlış alışın üstüne başka alış girildikten sonra yanlış alışın fiyatı yeniden düzeltilip silinirse kartta ara fiyat kalabilir; (3) 2.5.2'den önce yazılmış alışta daha eski kalan alış yoksa fiyat değişmez; (4) Silinenler'den geri yüklenen stok hareketinin fiyatı geri yüklendiği günden sayılır (arada yıl sonu varsa devir eski fiyatı okur).
- G5: taslağa kaydedilmiş vade, taslak yeniden açılınca tarihi izlemez. G6: önceki sürümde düzeltilmiş çekin eski yazısı kendiliğinden düzelmez.
- G3: karttan elle verilen taksitler, faturada taksit sayısı, ilk vade ya da aralık da değiştirilirse yeni plana bırakılır (kullanıcı yeni plan istemiştir).

## 10 DOSYA ALANI
`S/routes/invoices.mjs`, `S/routes/stock.mjs`, `S/routes/cheques.mjs`, `S/lib/bank/money-lines.mjs`, G4'ün saf işlevi için yeni `S/lib/stock-price.mjs`, `C/hof-invoices.js`, `C/hof-bank.js`, `C/hof-stock.js` (yalnız madde 29), iki yeni test, `test/e2e/senaryo-dokunmadan-para.mjs` ve `-fatura.mjs`'in 6'daki satırları, `test/bank-post-izinli.json` (tek satır). Başka dosya gerekirse yazılmaz, raporda söylenir. Derlenmiş paketi ana oturum üretir.

## 11 HIZ
- Yeni sorgular tek belge / tek ürün / tek evrak içindir. G4 ürün başına iki küçük okuma yapar (`stock_price_history(item_id, changed_at)` indeksi var); `MIN(changed_at)` belge başına BİR kez okunur. G1'in bakiyesi yalnız seçeneği açan tekil yanıtta ve açığı olan satış kartında, adaylar yalnız bakiye açıktan küçükse okunur; toplu yollara (liste, toplu kaydetme, toplu PDF, e-Belge) girmez. G8 aynı sorguya bir koşuldur. Öğe başına ağır okuma eklenmez.
- Ölçülecek (ana oturum, aynı veriyle önce / sonra): 200 belgelik toplu silme, 5.000 hareketli müşterinin fatura kartı, Banka › Genel Bakış.

## 12 SIRA
G1 → G2 → G4 → G5 → G6 → G7 → G8 → G9 → G10 → G3. Her biri kendi commit'i; her commit'te o işin hücreleri yeşil, sonra kendi yedek dalına gönderilir.

## 13 ANA OTURUMUN YAMASI (ajan DOKUNMAZ)
`C/hof-accounts.js:93–106` `syncEntryHelp`: tek hesapta seçim kutusu olmadığı için formun üst açıklaması açılıştan önceki tarihte de tutarın seçilen karta yazıldığını söyler. 'Hesapsız' koşuluna `|| Boolean(pick?.querySelector('[data-bank-before="hesapsiz"]'))` eklenir. Dosya `go-ekran`'ındır; onun birleşiminden sonra tek satır olarak girer. Bu yamadan önce G9-1'in yalnız üst açıklama denetimi kırmızıdır; ajan bunu raporda söyler, testi gevşetmez.
