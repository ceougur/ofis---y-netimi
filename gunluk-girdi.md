# 2.5.5 `gunluk` — İŞ EMRİ: günlük iş incelemesinin dokuz bulgusu (G1–G9)

Ajan: `gunluk`. Taban: `t255-taban` (2.5.4'ün son hâli; satırlar ace3aad17'ye göre, işlev adı esastır). Göç YOK, yeni sütun YOK, defter kuralı sürüm numarası YÜKSELMEZ. Kısaltma: `C/` = `client/assets/`, `S/` = `server/`, INV = `S/routes/invoices.mjs`, HINV = `C/hof-invoices.js`.

## 1 KARARLAR
- Kullanıcı (23.12.2026): "Önerini uygula, 2.5.5 e bırak, tasnif et ve sıralamasını ve yapacak ajanı, betiğini belirle"; planın önerilerine: "Hepsinde öneri".
- G7, S-255-11 = A (kullanıcı 23.12.2026; "Hepsinde öneri"): "Miktar, fiyat, tarih ve müşteri aynıysa taksitlere dokunulmasın."
- G3'ün (b) bölümü S-255-16'nın yanıtını BEKLER. Yanıt görev metninde yoksa yalnız (a) yazılır, (b)'ye başlanmaz, raporda söylenir. S246 = B ve S249 = A (Düzenle yeni ödeme planı kurar) elle dokunulmamış kartta her iki yanıtta KORUNUR.
- HIZ İLKESİ (21.12.2026): milisaniye farkı bulgu değildir.
- BAŞ MİMAR KARARLARI: G2'de tek ölçü `updatedAt` eşitliğidir, e-Belge durumu değişmişse de ret verilir; G4'te aynı fiyatla sonradan yazılmış alış duruyorsa karta dokunulmaz ve eski belgenin ayrımı geçmişin ilk satırından yapılır; G5'te programın doldurduğu 'İlk Vade' de tarihi izler; G6'da faturanın eki (numara, not) korunur; G9'da cümle yolun yönüne göre 'ödeme' / 'tahsilat' der; G3'te elle değiştirilmiş kart adı da taşınır.

## 2 BUGÜN NASIL
- G1 HINV:2887 `payForm(doc)`: :2913 `HOF.bank.attachPicker(form, { methodName, card, direction })` POS seçeneği vermez; :2918–2930 `onSubmit` gövdeyi elle kurar (`kind, amount, date, method, invoiceId, note, bankAccountId`), POS alanları gitmez. Sonuç: tek POS'ta seçim ve taksit sorulmadan yazılır, iki POS'ta sunucu 400 "POS seçin: …" der ve seçecek kutu yoktur. Aynı form fatura kartından, Takvim'den ve zilden açılır (`payDoc` :4107). Doğru örnek: `C/hof-accounts.js:1306–1307` (seçici) ve :1373–1375 (`HOF.bank.accountBody`); POS alanlarını `C/hof-bank.js:3293–3315` `accountBody` düzenler.
- G2 Üç yazım yolu sürüm bakmaz: `PUT /invoices/:id` INV:4428, `/issue` → `issueDraft` :4441, `/edit` :4476 → `editInvoice` :1233. `holdInvoice(…, "editing")` yalnız AYNI ANDAKİ iki isteği ayırır. INV:623 `updatedAt`'i okur ama `shape` (:1088) ve `detail` yanıta koymaz. Örnek denetim: `S/routes/cheques.mjs:609`.
- G4 Kartın Alış Fiyatı'nı yazanlar `S/routes/stock.mjs:811` (`invoiceStock.add`) ve :490 (Stok › Giriş). Geri alan yok: `reverseEffects` INV:3850 → `removeFor` stock.mjs:815 ve hareket silme :601 yalnız hareketi siler. `stock_price_history` (göç 61, `S/lib/migrations.mjs:1864–1893`; `item_id, old_price, new_price, changed_at`) kart fiyatının her değişikliğini tetikleyiciyle saklar.
- G5 HINV:1956 `calcOnce` boş vadeyi `calc.dueDays` ile bir kez doldurur ve elle yazılmış vadeden ayırmaz; :652 `dueOf` yalnız `dueFollows` (Düzenle) hâlinde tarihi izler. 'İlk Vade' :2201–2205'te program tarafından bir kez dolar (ertesi ay, gün en çok 28).
- G6 `S/routes/cheques.mjs:302` `noteFor` metni kurar. `PUT /cheques/:id` (:602–667) tutar, cari, kart, tarih değişince (`coreChanged` :539) satırları yeniden yazar; yalnız vade / no / banka değişince yazmaz. Metni taşıyan satırlar: (1) `account_entries.note` (`source = 'cheque'`, `source_id` = evrak; alındı, verildi, ciro edildi, karşılıksız); (2) `plan_entries.note` (`cheque_id`; taksite sayılan tahsilat ve ters kaydı); (3) `fin_events.description` (`cheque_deposit`, `cheque_withdraw`; `S/lib/bank/collections.mjs:169` `describe`). Tahsil / ödeme para satırının açıklaması canlı kurulur (`S/lib/bank/money-lines.mjs:212`), dokunulmaz.
- G7 stock.mjs:588–589: iadenin her düzeltmesi `undoReturnCuts` + `trimReturn` çağırır. İade faturasında `editInvoice` :1342 `reverseEffects` → :1346 `undoReturnCuts` → `writeIssued` :3742 `retarget`, :3744 `captureArchivedHeld`; `payment_json` baştan yazılır (:3601), kesim kaydı kaybolup yeniden doğar.
- G8 money-lines.mjs:697–706 `flows()` 'fee' sorgusu POS geçişinin (`pos_settlement`) komisyonunu ayrı gider sayar; Banka Bakiye Raporu saymaz. Çağıranlar `S/routes/bank.mjs:78` (Genel Bakış), `S/routes/overview.mjs:127` (Anlık Durum).
- G9 hof-bank.js:2941–2963 `pickerHtml` ("… kredi kartına yazılır." / "… hesabına yazılır."), :3160–3175 `syncBalances` ('İşlemden Sonra') açılış tarihine bakmaz; sunucu `S/lib/bank/module-ref.mjs:75–77, ~150–165` bakar. Hesap listesi `openingDate`'i zaten döndürür (`S/lib/bank/accounts.mjs:874`). Fatura formunun peşin satırı HINV:1456, :1531–1546.
- G3 INV:3461 `ownPlanToKeep`, :3469 `samePlanShape`, :3725–3734: ödeme planı aynı değilse kart kaldırılır, `createForAccount(user, doc.account, { …, note: what })` ile yenisi kurulur; not, grup, telefon, kayıt bağı, kart numarası ve elle verilen vade / açıklama gider.

## 3 YAPILACAK
**G1**
1. HINV:2913 seçiciye `pos: sale ? {} : null` eklenir. Kutular cari formundaki ile AYNI bileşendir (`hof-bank-pos.js` `fieldsHtml`), yeni metin yazılmaz.
2. `onSubmit`: `const body = { ...data, kind: sale ? "in" : "out", invoiceId: doc.id }; HOF.bank?.accountBody?.(body, data.method);` — elle kurulan `account` / `body` satırları kalkar. Alışta kart (`cardAccountId` → `bankAccountId`) ve Havale / EFT bugünkü gövdeyi verir; 'Çek / Senet' dalı AYNEN. Sunucu değişmez.

**G2**
3. `detail()` (INV:1477) yanıtına `updatedAt: row.updatedAt` eklenir (listeye eklenmez).
4. INV'de yerel `assertFresh(id, updatedAt)`: `updatedAt` boşsa döner; taze satırın `updated_at`'i farklıysa `HttpError(409, "Bu fatura siz bakarken değişti. Kartı yenileyip yeniden deneyin.", { code: "invoice-stale" })`.
5. Çağrı yerleri: `PUT` → `readJson`'dan SONRA, `writeDraft`'tan önce. `issueDraft` → başta ve `writeIssued`'dan hemen önce (arada EDM beklemesi var). `/edit` → `holdInvoice`'tan sonra, `confirmDraft`'tan ÖNCE, `try` içinde (`confirmDraft` satırın `updated_at`'ini kendisi değiştirebilir; sonra bakılırsa kullanıcının kendi kaydı reddedilir). Toplu kaydetme `updatedAt` göndermez, değişmez. :3636'daki taslak iletisi AYNEN kalır.
6. HINV `startForm` (:662): Düzenle'de ve taslakta `form.updatedAt = belge.updatedAt`; Kopyala ve yeni belgede yok. `submitForm` (~:2499) alanı yalnız PUT, `/issue` ve `/edit` gövdesine koyar. Ret cümlesi formdaki hata yerinde görünür; form kapanmaz, yazılanlar durur.

**G4**
7. `invoiceStock.restorePrice(itemId, { price, since })` (stock.mjs). Sırayla: (a) kart fiyatı ile `price` farkı ≥ 0,005 → dokunma; (b) ürünün KALAN hareketlerinde `since`'ten sonra yazılmış, aynı fiyatlı (< 0,005) bir alış girişi varsa → dokunma; (c) `stock_price_history`'de bu ürünün `changed_at >= since` olan EN ESKİ satırının `old_price`'ı (boşsa 0) yazılır; (d) böyle satır yoksa: tabloda (herhangi bir ürün) `MIN(changed_at) <= since` ise belge fiyatı değiştirmemiştir → dokunma; değilse (belge fiyat geçmişinden eski) kalan SON fiyatlı alış girişinin fiyatı, o da yoksa dokunma.
   Alış girişi: `kind = 'in'`, `reason = ''`, devir / açılış satırı değil. Yazıldığı an: faturalıda faturanın `issued_at`'i, faturasızda hareketin `created_at`'i. Fiyatı: faturalıda `amount / qty` (4 hane), faturasızda `unit_price`. Yazım `unit_price` + `updated_at = now()` (geçmişe olağan satır düşer).
8. `reverseEffects` (INV:3850): `!edit && invoice.kind === "purchase"` iken `removeFor`'dan hemen SONRA mal kalemlerinin her ürünü için bir kez: `price` = `cardPriceOf` (aynı ürün iki kalemdeyse SONUNCUSU), `since = invoice.issuedAt`. İptal, Sil, toplu iptal ve toplu silme buradan geçer; o yolların kendisi DEĞİŞMEZ.
9. Düzenle: `editedCardPrice` AYNEN. `writeIssued`'da alış düzenlenirken `recorded`'da olup yeni kalemlerde OLMAYAN ürün için, yeni hareketler yazıldıktan sonra aynı çağrı (`since` = belgenin değişmeyen `issued_at`'i; hareketin `created_at`'i Düzenle'de yenilendiği için KULLANILMAZ).
10. Stok hareketi silme (:601): silinen satır alış girişi ve `unitPrice > 0` ise `DELETE`'ten sonra aynı çağrı (`since = previous.createdAt`), yalnız `stock.manage` yetkisi olanda (yazan :490 ile aynı koşul). Fiyat değiştiyse Silinenler kaydının `payload`'una `cardPrice: { from: silinen fiyat, to: dönülen fiyat }` eklenir.
11. `restoreMove` (:868): `payload.cardPrice` varsa ve kart hâlâ `to` (< 0,005) ise `from` yeniden yazılır. Silinen fatura 'İptal Edildi' olarak döner (etkisiz) → fiyat YAZILMAZ.

**G5**
12. `form.pay.dueAuto` = programın koyduğu gün sayısı (0 = yok). `dueOf(form)`: `dueFollows` → fatura tarihi; `dueAuto` > 0 → fatura tarihi + `dueAuto` gün (tarih tam değilse boş); değilse `form.pay.dueDate`. `calcOnce` (:1956): `if (form.pay.dueAuto || !dueOf(form)) form.pay.dueAuto = calc.dueDays || 0;` (`dueFollows` iken dokunulmaz). Cari değişince yeni carinin günü kendiliğinden gelir; vade günü olmayan caride kutu boşalır.
13. Vade kutusuna elle yazılınca (:2131; boşaltma dahil) `dueAuto = 0` ve `dueFollows = false`; boşaltılan kutuyu sonraki hesap bugünkü gibi yeniden doldurur.
14. 'İlk Vade': program doldurduysa `installments.firstAuto = true` ve değer tarihten yeniden hesaplanır; elle yazılınca `false`. Hesap tek yardımcıda (`firstDueOf(form)`); `restHtml` (:1751), `payBody` (:1885) ve :2201 onu kullanır. Düzenle ve kayıtlı taslak açılışında iki işaret de YOKTUR: kayıtlı vade durur.

**G6**
15. cheques.mjs'te `renameNotes(previous, next)`; PUT'ta `coreChange` DEĞİLSE ve no / banka / vade değiştiyse, `UPDATE cheques`'ten sonra aynı işlemde. (1) ve (2) satırlarının her biri için dört başlıkta (receive, issue, endorse, bounce) eski = `noteFor(previous, kind)`, yeni = `noteFor(next, kind)`: satır eskiye EŞİTSE ya da `eski + " · "` ile BAŞLIYORSA o parça yenisiyle değişir, kalan ek (fatura numarası, kullanıcının notu) durur, toplam 300 karakterde kesilir; değilse dokunulmaz.
16. (3) `fin_events`: `describe`'ın orta parçası (`Çek No … · banka · vade …`) eski bilgilerle kurulur, açıklamada ` · ` sınırları arasında birebir geçiyorsa yenisiyle değişir. Biçim cheques.mjs'te kurulur (collections.mjs dosya alanı dışında).
17. Yalnız `note` / `description` yazılır; `updated_at`, `created_at`, tutar, tarih, sıra değişmez. Kilitli dönemdeki satırın yazısı da değişir: açıklama kilit izinde yoktur (`S/lib/integrity-scope.mjs:52–66`; emsal `renumberNotes` INV:5205), Mutabakat uyarısı doğmaz. Etkilenen cari ve kart kimlikleri `touched`'a eklenir (açık ekranlar yenilensin).
18. `test/bank-post-izinli.json`'a `renameNotes` satırı (`tur: "bag"`, tablolar `account_entries`, `plan_entries`, `fin_events`).

**G7**
19. Stok (:588–589): `previous` ve `input` ikisi de `reason = return`, `pay = account` ve miktar, birim fiyat, tutar, tarih, cari AYNIYSA iki çağrı da yapılmaz; harekete bağlı kesim izi (`audit_events` 'stock.return.cuts') olduğu gibi kalır.
20. Fatura: INV'de `sameReturn(existing, doc, payment)` — satıştan iade, asıl fatura, tarih, cari, ödenecek tutar, kalemlerin (asıl kalem / ürün, miktar, birim fiyat, iskonto, KDV) ve peşin geri ödemenin toplamı aynı (para farkı < 0,005). Doğruysa `undoReturnCuts` (:1346), `retarget` (:3742) ve `captureArchivedHeld` (:3744) ÇAĞRILMAZ; eski `payment_json`'dan `lockAwareReturn, coverCuts, coverCutItems, ownCutItems, keptCovers, keptCoverItems, keptCut, keptSplits, heldCutItems` alanlarından var olanlar yeni `payment_json`'a AYNEN konur. Tek koşul bile değişmişse bugünkü yol AYNEN.

**G8**
21. money-lines.mjs:704 'fee' sorgusunun `WHERE` sonuna ` AND COALESCE(fo.type, fe.type) <> 'pos_settlement'`. Ters kayıt aynı koşulla kapsanır. Başka satır değişmez.

**G9**
22. hof-bank.js'te `beforeOpening(account, date, out)` → tarih tam ve hesabın `openingDate`'inden KÜÇÜKSE cümle, değilse `""`; `HOF.bank`'ta dışa verilir. Cümleler:
   - Kredi kartı: "Kartın açılış tarihi 24.11.2026. Bu tarihten önceki ödeme karta yazılmaz; Banka › Hesabı Atanmamış'ta görünür."
   - Banka hesabı: "Hesabın açılış tarihi 01.12.2026. Bu tarihten önceki tahsilat hesaba yazılmaz; Banka › Hesabı Atanmamış'ta görünür." (çıkışta 'ödeme').
   - Listeden elle hesap seçilmişse (kayıt 409 `bank-before-opening` alır) son bölüm: "…yazılmaz; listeden “Hesapsız (Açılıştan Önce)” seçin." — seçeneğin adı ekrandakiyle birebir yazılır.
23. `syncBalances` (:3160): yöntem kutusu olan formlarda (Kasa ↔ Banka transferi hariç) cümle varsa 'İşlemden Sonra' satırı ve tek hesap bilgi satırı (`[data-bank-single]`) gizlenir, yerine `<small class="hof-bank-pick-note" data-bank-before="hesapsiz">` yazılır (elle hesap seçilmiş, 409 alacak hâlde değer `sec`). Tarih, yöntem ya da hesap değişince yenilenir; açılış günü ve sonrasında eski hâline döner. `data-bank-before` belirip kaybolunca forma bir kez `change` gönderilir (sonsuz döngü olmadan) ki üstteki açıklama tazelensin (bkz. 13).
24. Fatura formunun peşin satırı (HINV:1456, :1531–1546) aynı yardımcıyı kullanır; fatura tarihi değişince yenilenir. Kayıt kuralı, 409 ve sunucu AYNEN.

**G3 (en son)**
25. (a) Her yanıtta: `editInvoice`, `reverseEffects`'ten ÖNCE faturanın eski kartını (kapalıysa da) okur: `ref_no, name, note, phone, group_id, subgroup_id, case_key, case_source, case_title`. Aynı caride kart yeniden kuruluyorsa `createForAccount`'a `{ ...doc.account, phone, groupId, subgroupId, caseKey, caseSource, caseTitle }`, `refNo`, `name` ve `note` bunlarla verilir. Not: eski not programın yazdığı metinse (belge adı + eski numara ya da '(gönderilecek)') yeni `what`; değilse kullanıcının notu AYNEN (boşaltılmışsa boş). Ad: carinin adıyla aynıysa yeni ad, değilse elle verilen. Cari değiştiyse hiçbiri taşınmaz.
26. (b) YANIT A ise: kart korunabilir (`keepPlan`), taksit sayısı, ilk vade, aralık ve cari aynı, YALNIZ tutar farklı ve kayıtlı taksitler `plans().validDistribution({ count, firstDue, everyMonths }, eski toplam)` sonucundan (vade, tutar, boş açıklama) farklıysa kart kaldırılmaz: tutar arttıysa `plans().growForInvoice(user, planId, fark, yeni toplam)` (son taksite), azaldıysa `plans().shrinkTail(user, planId, fark)` (sondan geriye). Elle dokunulmamış kart bugünkü gibi eşit bölünür. Fatura tarihi değiştiyse kartın kayıt tarihi yeni tarih olur; korunan bir vade yeni tarihten önceyse bugünkü yeni plan kurulur.
27. (b) YANIT B ise: bölme bugünkü gibi; `detail().plan`'a `handEdited` (26'daki karşılaştırma) eklenir ve HINV ~:2575'teki onay metnine, yalnız `handEdited` VE plan yeniden kurulacaksa, "Bu faturanın taksit kartında elle verdiğiniz vade, tutar ve açıklamalar silinecek." cümlesi eklenir. YANIT C ise (b) yazılmaz (BİLİNEN SINIR). `S/routes/plans.mjs`'e ekleme GEREKMEZ.

## 4 DOKUNULMAZ
- İptal / Sil yolunun denetimleri, ters kayıt, KDV dönemi (`fatura-1`); `hof-accounts.js`, `hof-cheques.js`, `hof-promises.js`, `hof-ui.css` (`go-ekran`); `hof-workspace.js` (`kucuk-e`); `accounts.mjs` (`go-sunucu`); `plans.mjs` (`para-1`).
- Kaydedilmiş satışın maliyeti, kilitli yılın değerlemesi, bakiyeler, KDV; düzeltilen banka fişinin ters kaydıyla toplama girmesi; açılıştan önceki kaydın hesapsız yazılması.
- Bakılan kararlar (çelişki bulunmadı): S246 = B, S249 = A, S235 = B, S234, S237, S238 = A, karar (4) / C7B §20.4–20.5 (S-255-11 daralttı), S236 = A, S-D4B1-1 = A, S230 = A, UX18, banka planı §3.5, §3.8, §8.4, §10.3, S12, BM-255-GUNLUK.

## 5 KABUL HÜCRELERİ
Bugün = 08.12.2026 (sahte saat), KDV dahil fiyat, aksi yazılmadıkça. "2" ile biten satırlar ikinci veridir.
| No | Adım | Beklenen | Hangi yanlış kod ne verirdi |
|---|---|---|---|
| G1-1 | İki POS (tek çekim %2,5; 3 taksit %3,5); 300,00 faturada + Tahsilat Ekle → POS, ikinci POS, tek çekim | kayıt o POS'ta, komisyon 7,50; fatura kapanır | seçim yok: 400 "POS seçin…" |
| G1-2 | Aynı, 3 taksit, Provizyon 445566, son 4 hane 1234 | komisyon 10,50; üç bilgi kayıtta; valör üç ayrı gün | taksit düşerse 7,50 |
| G1-3 | 1.840,00, tek POS %3,40 | "…POS'una yazılır." görünür; komisyon 62,56, net 1.777,44 | oran tabandan değilse farklı |
| G1-4 | DEĞİŞMEZ: aynı formdan Nakit 100, Havale 100 (iki banka, ikincisi); alışta Kredi Kartı 250 | hesap ve kart seçilen; borç / alacak aynı | gövde değişince hesapsız |
| G1-5 | Aynı form Takvim'den ve SMM'den | POS kutusu orada da var | — |
| G2-1 | 500 TL fatura iki pencerede açık; 1. kişi 640 yapar; 2. kişi yalnız not yazıp kaydeder | 409 + cümle; borç 640; ikinci formda not durur; yeniden açıp kaydedince 640 + not | denetim yoksa 500 |
| G2-2 | 1.250,00 taslak; 1. kişi 1.375,00 yapar; 2. kişi PUT, sonra Kaydet (`/issue`) | ikisi de 409; taslak 1.375,00, numara verilmemiş | yalnız `/edit` korunursa 1.250,00 |
| G2-3 | DEĞİŞMEZ: form açıkken faturaya 100 tahsilat, mahsup, çek bağlanır; sonra Düzenle | 200 | bağ değişikliği sayılırsa haksız 409 |
| G2-4 | DEĞİŞMEZ: `updatedAt`'siz üç istek; toplu kaydetme; Kopyala'dan yeni belge | 200 | — |
| G2-5 | Portal taslağı EDM'de yok (sahte servis); Düzenle | tek seferde 200 | denetim `confirmDraft`'tan sonraysa 409 |
| G4-1 | 21 Adet, 99,10; alış 6 × 971; İptal Et · ayrı veride Sil | 99,10; değer 2.081,10 | bugün 971 / 20.391,00 |
| G4-2 | 17 Adet, 43,25; alış 8 × 512,50; Sil; sonra 3 satış | 43,25; 735,25; satış maliyeti 129,75 | 8.712,50; maliyet 1.537,50 |
| G4-3 | Kart 43,25 → önce alış 61,40, sonra yanlış 512,50; yanlış silinir | 61,40 | ilk fiyata dönen kod 43,25 |
| G4-4 | Yanlış 512,50; sonra alış 47,80; yanlış silinir | 47,80 kalır | koşulsuz dönen kod 43,25 |
| G4-5 | Yanlış 512,50; Düzenle ile 498,00; Sil | 43,25 | son satırı okuyan kod 512,50 |
| G4-6 | İki kalemli alıştan yanlış ürün Düzenle ile çıkarılır; öbür ürün fiyatı aynı | çıkan 43,25; kalan kendi fiyatında | hareketin `created_at`'ini kullanan kod 512,50 |
| G4-7 | Stok › Giriş 8 × 512,50 silinir; Silinenler'den geri yüklenir | 43,25 → 512,50; araya elle 50,00 girilmişse geri yüklemede 50,00 | — |
| G4-8 | İki yanlış alış (512,50, sonra 530,00) toplu silinir | 43,25 | eskiden yeniye silen kod 512,50 |
| G4-9 | Yanlış fatura silinir, Silinenler'den geri yüklenir | 'İptal Edildi', fiyat 43,25 | fiyatı yazan kod 512,50 |
| G4-10 | Eski belge: fiyat geçmişi tablosu boş, kalan alış 61,40 · kalan alış yok | 61,40 · fiyat değişmez | — |
| G5-1 | Vade günü 12; tutar girilir (vade 20.12), tarih 10.11 | 22.11.2026; kayıtta da | bugün 20.12 |
| G5-2 | Alış, vade günü 30: 01.12 → 31.12; tarih 05.11 | 05.12.2026 | 31.12 |
| G5-3 | Cari değişir: 12 gün → 30 gün → vade günü yok (tarih 10.11) | 22.11 → 10.12 → boş | ilk carininki kalırsa 22.11 |
| G5-4 | Elle 15.01.2027 yazılır; tarih ve cari değişir | 15.01.2027 | hep tarih izleyen kod |
| G5-5 | Taksitlendir: 08.12 → 08.01.2027; tarih 10.11 · elle 25.01.2027 yazılmışsa | 10.12.2026 · 25.01.2027 | bugün 08.01.2027 |
| G5-6 | DEĞİŞMEZ: kayıtlı faturada tarih değişir (vadesi ayrı) · vadesi fatura tarihiyle aynı olan (2.5.4) | kayıtlı vade · yeni tarih | — |
| G6-1 | Çek 400,40, Akbank Kızılay, vade 17.02.2027, no boş; vade 19.02.2027, no AK-900 | "Çek alındı · No AK-900 · Akbank Kızılay · vade 19.02.2027" cari ekstresinde, faturadaki çekte "… · <fatura no>" ekiyle ve 'Bu Faturayı Kapatanlar'da | ek düşerse numara kaybolur |
| G6-2 | Senet SN-70, 1.275,00, taksite sayılmış; vade 09.03 → 19.03.2027 | cari ve kart satırı "Senet alındı · No SN-70 · vade 19.03.2027" | yalnız cariyi yazan kod kartta 09.03 |
| G6-3 | Ciro edilmiş, karşılıksız ve tahsile verilmiş çekte no / banka düzeltilir | bütün satırlar yeni bilgiyle; kullanıcının notu durur | — |
| G6-4 | Kilitli dönemdeki çekin vadesi; elle değiştirilmiş yazı | yazı yenilenir, Mutabakat temiz · elle yazılan durur | — |
| G6-5 | DEĞİŞMEZ: tutar, tarih, `created_at`, satır sırası, bakiye | birebir | sil-yaz yapan kod sırayı bozar |
| G7-1 | Stok: 900 = 3 × 300 (16.09, 16.10, 16.11), 29.08'de 1 iade, 18.09'da 150; iadenin açıklaması | 16.09 300 (150 kaldı) · 16.11 300 | bugün 16.09 300 · 16.10 150 · 16.11 150 |
| G7-2 | İade faturası, Mevcut Borç kartı, aynı sayılar | 16.10 300 (150 kaldı) · 16.11 300; bakiye ve Gecikmiş 450 | bugün 16.09 150 · 16.10 150 · 16.11 300 |
| G7-3 | Kendi kartlı 1.200 = 4 × 300 (10.10–10.01), 300 iade, 12.11'de 100; açıklama | önceki taksitler birebir: 10.11 300 (200 kaldı) · 10.12 300 · 10.01 300 | 10.10 100 · 10.11 200 · … |
| G7-4 | G7-2'den sonra iade iptal edilir | düzeltilmemiş iadenin iptaliyle aynı taksitler | kesim kaydını taşımayan kod son taksite yığar |
| G7-5 | DEĞİŞMEZ: miktar 1 → 2; fiyat, tarih, cari değişir; 31.10 kilidinden sonra açıklama | bugünkü sonuçlar (eski kodla karşılaştır) | — |
| G8-1 | POS 1.840,00 %3,40, valör günü | Giriş 0 · Çıkış 0 · Tr. Giriş 1.777,44 · Tr. Çıkış 0 | bugün 0 / 62,56 / 1.777,44 / −62,56 |
| G8-2 | + bankalar arası 500, ücret 12,60 | 0 / 12,60 / 2.277,44 / 500,00 | bütün gideri atan kod 0 / 0 / … |
| G8-3 | 1.200,00, 3 taksit %3,5; iki geçiş görülmüş ay | geçiş 386,00; Tr. Giriş 772,00, Çıkış 0 | 28,00 çıkış |
| G8-4 | Geçişin ters kaydı aynı gün | Giriş 0, Çıkış 0; iki transfer sütunu eşit, fark 0 | yalnız asıl türe bakan kod Giriş 62,56 |
| G8-5 | DEĞİŞMEZ: Faiz 200 → Düzelt 210 | Giriş 410, Çıkış 200 | — |
| G9-1 | Kart açılışı 24.11.2026; 20.11 tarihli 12,34 ödeme (cari formu ve faturadan) | kart cümlesi; 'İşlemden Sonra' ve "…yazılır." yok; kayıt Hesabı Atanmamış'ta | — |
| G9-2 | Tarih 24.11 yapılır · yeniden 23.11 | eski satır döner · cümle gelir | `<=` kullanan kod açılış gününde de yazar |
| G9-3 | Havale: açılış 01.12.2026, 25.11 tarihli 100 tahsilat | hesap cümlesi, 'tahsilat' | — |
| G9-4 | Açılış 07.12.2026, 02.12 tarihli 12,34; iki kart, biri elle seçili | "…listeden … seçin."; kaydedince 409 AYNEN | — |
| G9-5 | Fatura formunda peşin kart / havale satırı, fatura tarihi açılıştan önce | aynı cümle | — |
| G3-1 | 900 = 12.12, 12.01, 12.02; kart notu 'kefil: Ali', grup, telefon, kart no; tutar 960 | dördü de yeni karta taşınır | bugün hepsi gider |
| G3-2 | G3-1 + 2. taksit 25.01.2027 'söz verdi'; 960 · 500 | A: 300 · 300 (25.01) · 360 · A: 300 · 200 (25.01); B: 320 × 3 + uyarı | — |
| G3-3 | 681,45 / 4; 2. taksit 120,36 03.01.2027 'maaş gününde', 4. 220,37; 693,00 · 654,50 | A: 170,36 · 120,36 · 170,36 · 231,92 · A: 170,36 · 120,36 · 170,36 · 193,42; B: 173,25 × 4 · 163,62 × 3 + 163,64 | farkı ilk taksite yazan kod 181,91 · … |
| G3-4 | DEĞİŞMEZ: dokunulmamış 900 → 960, 600; yalnız not; tahsilat var; sayı ya da cari değişti | 320 × 3, 200 × 3; kart aynen; 409; yeni plan | — |

## 6 TESTLER
- Yeni: `test/gunluk-255.test.mjs` (G2, G3, G4, G6, G7, G8 ve G1'in API gövdesi), `test/e2e/senaryo-gunluk-255.mjs` (G1, G2 iki kullanıcı, G5, G9, G3-B uyarısı, G4-1 ve G6-1 ekrandan). ci.yml satırını ana oturum ekler. Sahte saat İLERLETİLİR (donuk saatte iki kaydın `updated_at`'i aynı kalır, fiyat geçmişine satır düşmez); `HUKUK_LICENSE_URL=http://127.0.0.1:9`; satır bölme `/\r?\n/`; her yeni hücre eski kodda kırmızı görülür, iletisi okunur (DEĞİŞMEZ hücreleri iki kodda da yeşildir).
- Beklentisi değişen: `test/e2e/senaryo-dokunmadan-para.mjs:740` `yenidenBoluyor` ve :748'deki `bilinen` SİLİNİR (G7). `senaryo-dokunmadan-fatura.mjs` ~:475 "çek kartında düzeltilmiş vade…" adımının `account_entries.note` deseni ve `closers` deseni kalkar (yazı artık çek düzeltilirken yenilenir), `payment_json` deseni kalır (G6). `test/bank-post-izinli.json` (madde 18). Başkasını bulmak için: `git grep -nE "payDoc|Tahsilat Ekle|stock_price_history|İşlemden Sonra|data-bank-single|vade [0-9]{2}\.|S24[69]|samePlanShape|stock\.return\.cuts" -- test`.
- Dar liste (`test/<ad>.test.mjs`): `ux18-cek-fatura-244 takvim-pil-kaynak fatura-215 fatura-217 ertelenen-224 numara-silinen-244 banka-230-46-iade-iptal supheli-240-k4-iptal ebelge-244-yerel-iptal izt4-s255-bagli-odeme-250 s229-acik-fatura-kart-payi-250 izt-izleyen-tur-250 izt2-izleyen-tur-250 dkfix-s234-kapali-kart-250 c7b-tur3-kart-250 ud4586e-kilit-kaydi-252 p1-komsu-hucre-253 p1-goc68-253 p1-iade-kesim-kaydi-253 p1-devirli-253 p0-kilit-artimli-253 t3hiz-esdegerlik-250 banka-210-raporlar banka-210-hiz-esdegerlik banka-210-transfer banka-210-post-statik banka-220-bakiye banka-210-gg3-eski-satir banka-210-yargic` + kaynak tarayıcılar `lisans-servisi-izolasyonu platform-tasinabilirlik yazim-duzeni ci-kapi-listesi kanit-araci yetki-gorunurluk form-izolasyon` + `npm run test:guvenilirlik` ve mutabakat testleri (bir kez, sonda).
  Ekran: `senaryo-gunluk-255`, `senaryo-dokunmadan-fatura`, `senaryo-dokunmadan-para`, `senaryo-pos-220`, `senaryo-banka-210`, `senaryo-banka-210b`, `senaryo-banka-220`, `senaryo-banka-rapor-243`, `senaryo-ux18-244`, `senaryo-kayit-tahsilat-244`, `senaryo-pil-karti-245`, `senaryo-izt-250`, `senaryo-izt2-250`, `senaryo-izt4-250`, `senaryo-g1-kart-253`.

## 7 KOMŞULAR
`git grep -nE "attachPicker|accountBody|reverseEffects|invoiceStock\.(add|removeFor)|unit_price = |dueOf\(|dueFollows|firstDue|noteFor\(|undoReturnCuts|trimReturn|retarget\(|\.flows\(|removeForInvoice|createForAccount" -- server client/assets`
- G4: `unit_price` yazan öbür yollar (ürün kartı, Excel) değişmez; devir geçmişi okur, yeni satırlar olağan fiyat değişikliğidir. G9: seçiciyi kullanan bütün formlar (cari, taksit, stok, çek, kayıt) aynı cümleyi alır; Kasa ↔ Banka transferi hariç.
- G6: faturanın Düzenle'si evrak satırını zaten yeni bilgiyle yeniden yazar; iki yol aynı metni vermeli.

## 8 KILAVUZA GİRECEK CÜMLE
- "Faturanın tahsilatını POS ile almak için fatura kartında **+ Tahsilat Ekle** → **POS**: POS'u ve taksit sayısını seçin."
- "**Bu fatura siz bakarken değişti** yazarsa faturayı başka biri düzeltmiştir: kartı yeniden açın, son hâlini görüp düzeltmenizi yazın."

## 9 BİLİNEN SINIRLAR
- G2: form açıkken e-Belge gönderimi denenip başarısız olursa ya da kaydın yanıtı bağlantı kopup kaybolursa ikinci kayıt da bu uyarıyı alır; kart yeniden açılınca düzelir.
- G4: iki yanlış alış tek tek, önce ESKİSİ sonra YENİSİ silinirse kart eskisinin fiyatında kalır (100,00 / 971 örneğinde 99,10 yerine 100,00); toplu silme doğru. İlk kayıttan sonra Düzenle ile eklenen ürünün fiyatı arada başka yerden değiştiyse daha eski fiyata dönebilir. Fiyatı sonradan elle yine aynı sayıya getirilmiş kart da geri alınır.
- G5: taslağa kaydedilmiş vade, taslak yeniden açılınca tarihi izlemez. G6: önceki sürümde düzeltilmiş çekin eski yazısı kendiliğinden düzelmez.

## 10 DOSYA ALANI
`S/routes/invoices.mjs`, `S/routes/stock.mjs`, `S/routes/cheques.mjs`, `S/lib/bank/money-lines.mjs`, `C/hof-invoices.js`, `C/hof-bank.js`, iki yeni test, `test/e2e/senaryo-dokunmadan-para.mjs` ve `-fatura.mjs`'in 6'daki satırları, `test/bank-post-izinli.json` (tek satır). Başka dosya gerekirse yazılmaz, raporda söylenir. Derlenmiş paketi ana oturum üretir.

## 11 HIZ
- Yeni sorgular tek belge / tek ürün / tek evrak içindir; G4 ürün başına en çok üç küçük okuma yapar (`stock_price_history(item_id, changed_at)` indeksi var; `MIN(changed_at)` belge başına BİR kez okunur). G8 aynı sorguya bir koşuldur. Öğe başına ağır okuma eklenmez.
- Ölçülecek: 200 belgelik toplu silme ve Banka › Genel Bakış, önce / sonra aynı veriyle (ana oturum).

## 12 SIRA
G1 → G2 → G4 → G5 → G6 → G7 → G8 → G9 → G3. Her biri kendi commit'i; her commit'te o işin hücreleri yeşil, sonra kendi yedek dalına gönderilir. G3 (a) yanıt beklemez.

## 13 ANA OTURUMUN YAMASI (ajan DOKUNMAZ)
`C/hof-accounts.js:93–106` `syncEntryHelp`: tek hesapta seçim kutusu olmadığı için formun üst açıklaması açılıştan önceki tarihte de tutarın seçilen karta yazıldığını söyler. 'Hesapsız' koşuluna `|| Boolean(pick?.querySelector('[data-bank-before="hesapsiz"]'))` eklenir. Dosya `go-ekran`'ındır; onun birleşiminden sonra tek satır olarak girer. Bu yamadan önce G9-1'in yalnız üst açıklama denetimi kırmızıdır; ajan bunu raporda söyler, testi gevşetmez.
