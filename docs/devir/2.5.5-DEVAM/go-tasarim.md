# go — Gider Ödemesi (Karşılığını da Yaz) + Alacak Yaz'ın Nedeni + Değersiz Alacak'lı caride uyarı — 2.5.5 TASARIM NOTU

Kod okuması: `/root/destek-ortam/ana-yk/aday-254` (2ea74165c). Kısaltma: ACC = server/routes/accounts.mjs · OI = server/lib/obligation-input.mjs · AL = server/lib/account-lines.mjs · LA = server/lib/accounts.mjs ·
GL = server/lib/general-ledger.mjs · LED = server/routes/ledger.mjs · INV = server/routes/invoices.mjs · HA = client/assets/hof-accounts.js · PG = docs/devir/2.5.2-DEVAM/pg-tasarim.md.

**Kararlar (yeniden açılmaz).** S-PG-1…8 = A, S-PG-9 = B; BM-PG-1 = Seçenek 1, BM-PG-3 (docs/2.5.2-IS-LISTESI.md:396–397). Görev metninde ANILMAYAN ama bu işe bağlanmış dört karar daha var (aynı belge :446, :489):
- **S-KS35-3 = A** Müşteri türlü caride Karşılığını Yaz yazılamaz — Yazılamayanlar'da "Müşteri carisi".
- **S-KS35-4 = A** Gider Ödemesi'nin carisi değişince açık borca giden kısım YENİ caride yeniden ölçülür (T1'in alışı 3.000 yeniden açık, T2 bakiyesi 0, gider 12.000).
- **S-KS35-5 = B** Şüpheli kaydı olan caride bugünkü kural: şüpheli pay "ödenecek" tarafına girmez (500 gider, şüpheli 1.000 aynen, bakiye 1.000).
- **S-DKKCSE-1 = A** Çek / senetle (ciro dahil) ödemenin avansı yazılamaz; cümle AYNEN: "Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin."
S-MMI-2 = A, S-MMI-7 = A: docs/devir/2.5.3-DEVAM/mmi-rapor.md:269–279, 310–316.

## 1. Bugünkü durum
1. Programda Gider Ödemesi yok. Cari hareketinin tek yazıcısı addEntry (ACC:1168); uçlar POST ACC:1507, PUT ACC:1547, DELETE ACC:1653, geri alma restoreEntry ACC:2644 (çağıran routes/trash.mjs:521). Üçü de `bank.post` ile tek işlemdir.
2. Borcu olmayan cariye ödeme avans kalemi olur: openDueItems ACC:2490; kaynak kümesi RECEIVABLE_ITEM_ORIGINS ACC:2488; etiket TEK yerde, ACC:2510 ("Tahsil Edilecek Borç"). Ödeme kalemini Borç Yaz'dan ayıran alan yok.
3. Tek borç sırasının ve fatura kapamasının girdisi İKİ kurucudan geçer: tek cari `accountSettleInput` (OI:341), toplu `batchSettleInput` (OI:129). Devir planı (devir/plan-reader.mjs:505, 917), şüpheli ayırıcı (bank/doubtful.mjs:211),
   yaşlandırma (receivable-aging.mjs:50, 131) ve INV:844, 936, 984, 995, 2730 bu ikisini kullanır. `withExtras` (OI:337) yalnız kuyruk yolunda çalışır; INV:936 (eski kapama), 984 ve 2730 onu ÇAĞIRMAZ.
4. Satır → rol: LA:93 bilinmeyen kaynağı "account" sayar; classifyLine (invoice-settle.mjs:83, varsayılan kol :139) Alacak'ı yükümlülük, Ödeme'yi bağsız ödeme yapar.
5. Defter: Alacak Yaz B 770.90 / A CH (GL:586; UNCLASSIFIED_GL.creditWrite GL:55). Cari türüne bakılmaz. **611 hesap planında YOK** (ACCOUNT_PLAN'da 610'dan sonra 621, GL:203–205); mali tablo eşlemesi 610–612'yi B kalemine koyar
   (financial-statements.mjs:47).
6. Kapı: integrity-scope.mjs:72 ENTRY_SOURCES = "", invoice, cheque, stock, bank. Tanınmayan kaynak her yazımı TAM kapıya düşürür (:211). Kilit izi: LOCK_FIELDS :62, account_source_lock (integrity.mjs:290–294).
7. Değersiz denetimi (writeOffBalanceGuard, bank/doubtful.mjs:848) PUT ve DELETE'te var (ACC:1628, 1676); POST'ta yok — yeni Alacak Yaz sessiz kabul edilir (gerekçesi ACC:1624 "YENİ Alacak Yaz avans — KABUL").
8. Mahsup adayı `source = ''` ister (INV:5015); yeni kaynaklı satır kendiliğinden aday olmaz. Ek iş yok.
9. WhatsApp Ödeme Hatırlatma 2.5.4'te DEĞİŞTİ (PG §1.2 W eskidi): kişi artık cari kartındaki Gecikmiş Borç'tan seçilir (whatsapp/queue.mjs:158–161) ve yalnız Tedarikçi elenir (:577). **Türü "Diğer" olan ev sahibi, karşılığı girilmemiş 9.000'lik
   kira ödemesi yüzünden hatırlatma alabilir** → SORU S-GO-2.
10. Alacak Yaşlandırma'nın "faturasız" kısmı bakiyeyi en YENİ borç / ödeme satırına dağıtır ve account_entries'i doğrudan okur (receivable-aging.mjs, `kind IN ('debt', 'out')` sorgusu) — BM-PG-1'in girdi düzeltmesi buraya ulaşmaz (§2.3).

**PG'nin eskiyen yerleri:** satır numaralarının hepsi; WhatsApp (madde 9); "form açılışında ek istek yok" (§7.3) yanlış — açık borç ÖDEME TARİHİNDE ölçülür, kartın bugünkü görünümünden bulunamaz (§2.2); iki kolon yetmez, üç gerekir (§2.1).

## 2. Çözüm
### 2.1 Veri
Karşılık ayrı cari satırıdır: `kind 'credit'`, `source 'expense'`, `source_id` = ödeme satırının kimliği. Üç yeni kolon (§4). İşaret ve bölünme ÖDEME satırında durur:
- `expense_open_minor`: −1 = işaretsiz; ≥ 0 = Gider Ödemesi ve "açık borca giden kısım" A (kuruş). Karşılık K = max(0, P − A). K = 0 ise karşılık satırı YOKTUR, işaret kalır.
  Neden saklanır: A'yı P − K'den türetmek düzeltmede bozulur. Örnek 12.000 (A 3.000) → 2.000 (K 0) → 12.000: kural 9.000 ister; türetilirse A 2.000 olur, karşılık 10.000 yazılır ve 1.000 borç açık kalır.
- `gl_reason`: ödemede ve karşılığında gider türü kodu; müşterideki Alacak Yaz'da `discount`; öbür satırlarda ''.
Sıra: karşılığın `created_at`'i ödemeninkinden 1 ms öncedir (yeni kayıtta da sonradan yazımda da) → ekstre Alacaklı 9.000 → 0. Gerçek yazım anı denetim izindedir.

### 2.2 Sunucu — yeni modül `server/lib/expense-payment.mjs` (saf kural + küçük SQL; ACC şişmesin)
- `EXPENSE_CHOICES`: invoice-math.mjs:65 EXPENSES'ten asset, bank, commission ÇIKAR; `salary: "Maaş ve Personel" → 770` eklenir ("Temizlik ve Güvenlik"ten sonra). Fatura listesi DEĞİŞMEZ.
- `expenseGl(code)`: 760 / 770 ana hesap; `other` ve '' → 770.90.
- `openPayableAt(accountId, date, exceptId)`: carinin satırlarından tarihi ≤ date olanlar (düzeltilen ödeme ve karşılığı hariç) + aynı süzgeçle mahsuplar → `buildObligations`; `side === "payable"` kalemlerin `remaining` toplamı. Faturası listede olup satırı
  süzülmüş belge kalem doğurmaz (denendi: dene-cift.txt satır 6).
- `pairOf(paymentId)`: `source = 'expense' AND source_id = ?` (dizin var: idx_account_entries_source, migrations.mjs:619).
- `withoutExpensePairs(lines)` — **BM-PG-1'in yeri**: karşılık satırı çıkar, ödemenin borcu K kadar azalır (0 ise satır da çıkar); çift yoksa AYNI dizi döner; ödemesi bulunmayan karşılık olduğu gibi kalır. ~12 satır, çağrı 2 satır:
  OI:129 `batchSettleInput` ve OI:341 `accountSettleInput` dönüşündeki `lines`. `withExtras`'a KONMAZ (madde 1.3: üç yol onu çağırmaz). obligation-queue.mjs ve invoice-settle.mjs'e DOKUNULMAZ.
  Denendi (saf kuyruk, `dene-cift.mjs` → `dene-cift.txt`, çıkış 0): tam gider ve bölmede kalem yok; aynı gün Borç Yaz 2.000'de açık kalem Borç Yaz'ın kendisi (bağsız hâlde ödemenin avansı); sonradan 10.10 alış 4.000'de açık olan fatura
  (bağsız hâlde karşılık).

### 2.3 Çiftin yaşamı
| İşlem | Yer | Davranış |
|---|---|---|
| Kaydet | POST ACC:1507, `write` | Ödeme kimliği önce üretilir (addEntry'ye `id` alanı); A ölçülür; karşılık + ödeme aynı `write` içinde. Kasa / banka / kilit reddi ikisini de geri alır |
| Düzelt | PUT ACC:1547, `write` | tutar: A sabit; tarih, açıklama: karşılığa da; cari: A yeni caride yeniden ölçülür, karşılık taşınır; `expense: false`: karşılık silinir, işaret −1; `true` (işaretsizken): A = bugünkü bağsız dağılımda ödemenin kapattığı kısım, K = kalan |
| Karşılığı tek başına | requireEntryRight ACC:1410 | 409 `expense-linked`; `editable` zaten yalnız `source === ""` (ACC:265) |
| Sil | DELETE ACC:1653 | karşılık önce, ödeme sonra, tek `write`; Silinenler'de TEK öğe, yük `expense: { id, amount, createdBy, createdAt }`; başlık ayrıntısı "Gider Ödemesi" |
| Geri al | restoreEntry ACC:2644 | iki satır aynı kimliklerle; INSERT'e `gl_reason`, `expense_open_minor` eklenir (Alacak Yaz'ın nedeni de böyle döner); eski yük → −1 / '' |
| Değersiz denetimi | ACC:1628, 1676 | çiftin iki satırı da yazıldıktan sonra bir kez `check()` |
| Yaşlandırma | receivable-aging.mjs sorgusu | ödeme satırının tutarı karşılığı kadar düşülür (0 ise atlanır); yalnız `source = 'expense'` satırı varsa ek küçük sorgu |
"BAŞ MİMAR YORUMU" (kullanıcıya gösterilir): işaretsizken kutu işaretlemek tek kalemlik Karşılığını Yaz'dır (PG §3.3), bu yüzden K = avansın kalanı. Tür sonradan Müşteri olursa var olan çift durur ve düzeltilebilir; yeni işaret konamaz.

### 2.4 İstek / yanıt SÖZLEŞMESİ (sunucu ve ekran ajanları buna uyar)
**POST / PUT `/api/workspace/accounts/:id/entries[/:entryId]`** — yeni alanlar:
| Alan | Tür | Anlam |
|---|---|---|
| `expense` | boolean | POST'ta yok = false. PUT'ta yok = değişmez (eski istemci), false = kaldır, true = işaretle / koru |
| `expenseCode` | string | EXPENSE_CHOICES anahtarı; boş = "other". `expense` true değilse yok sayılır |
| `expenseDefault` | boolean | yalnız `expense` alanı gönderilen kayıtta okunur: true → carinin varsayılanı = `expenseCode`; false → varsayılan kapanır; yok → değişmez |
| `reason` | "" \| "discount" | yalnız Müşteri türlü caride Alacak Yaz (kind credit). POST'ta yok = ""; PUT'ta yok = değişmez; yön Borç'a dönerse ya da cari değişirse "" olur |
| `writeOffOk` | boolean | §2.7 onayı |
Yanıt (bugünkü cari görünümü + ): `account.expenseDefault` ("" \| kod) · her harekette `glReason` · işaretli ödemede `expense: { code, label, amount, open }` (TL) · karşılıkta `source: "expense"`, `sourceId`, `editable: false` · avansı olan ödemede
`avansLeft` (TL, > 0 ise; cari kartındaki düğme bununla) · POST / PUT'ta `expenseWritten: { amount, open }`.
**GET `/api/workspace/accounts/:id/open-payable?date=YYYY-MM-DD[&except=<entryId>]`** (accounts.manage) → `{ date, open }` (TL).
**GET `/api/workspace/accounts/expense-candidates`** (accounts.manage; `/:id`'den ÖNCE kaydedilir, ACC:1857) → `{ items: [{ entryId, accountId, accountName, refNo, date, note, amount, entryAmount, expenseCode, code, reason }], total }`; `amount` = kalan,
`expenseCode` = carinin varsayılanı ya da "other"; `code` / `reason` yazılamayanda dolu. `total` yalnız yazılabilenler.
**POST `/api/workspace/accounts/expense-offsets`** `{ items: [{ entryId, amount, expenseCode }] }` (en çok 500; x-hof-request ile bir kez) → `{ written: [{ entryId, accountId, amount }], skipped: [{ entryId, code, reason }], total }`. Yazılabilenler TEK işlemde;
yazılamayan kalem hata değildir, `skipped`'a düşer. Tek kalemlik düğme de bu ucu kullanır.
**DELETE** ve **Silinenler geri al**: yeni alan yok.
Yazılamama kodları (öncelik sırasıyla) ve cümleleri: `devir` "Devirden önceki yıl; bu ödemenin karşılığı buradan yazılmaz." · `cheque` S-DKKCSE-1 cümlesi AYNEN · `customer` "Müşteri carisi" · `locked` "Dönem kilitli (31.10.2026'ya kadar) — önce Dönem
Kilidi'ni kaldırın" · `linked` (S-GO-1) · `pos` "POS İadesi gider ödemesi değildir." · `closed` "Bu ödemenin karşılığı girilmiş ya da ödeme kapanmış."
Hatalar:
| Durum | code | Cümle |
|---|---|---|
| 400 | `expense-code-invalid` | Gider Türü listede yok; listeden seçin. |
| 409 | `expense-customer` | Gider Ödemesi yalnız Tedarikçi ve Diğer türlü caride işaretlenir. |
| 409 | `expense-linked-doc` | Faturaya ya da iadeye bağlı ödeme gider ödemesi olarak işaretlenmez; gider faturada yazılıdır. |
| 409 | `expense-method` | POS İadesi gider ödemesi olarak işaretlenmez. |
| 409 | `expense-linked` (+ `paymentId`) | Bu satır bir gider ödemesinin karşılığı; ödemeyi açıp Gider Ödemesi kutusundan değiştirin. |
| 409 | `expense-stale` | Seçilen ödemelerden birinin kalanı değişti; hiçbiri yazılmadı. Listeyi yenileyip yeniden deneyin. |
| 400 | `reason-invalid` | Neden yalnız müşterinin Alacak Yaz kaydında seçilir. |
| 409 | `credit-over-write-off` (+ `creditBalance`) | §2.7 cümlesi |
**Mobil** (mobile-write.mjs:58 `odeme`): `fields`'a `expense` (FLAGS :30'a da) ve `expenseCode` eklenir. `expenseDefault` mobilden değişmez. Mobil cari yanıtında `type` ve `expenseDefault` bulunmalı (DOĞRULANMADI).

### 2.5 Ekran
- **Ödeme formu** (editEntry HA:1254, alanlar :1271 sonrası): Ödeme Yolu'nun altında onay kutusu **Gider Ödemesi (Karşılığını da Yaz)**; işaretliyken **Gider Türü** ve "Bu caride hep işaretli gelsin". Görünür: Ödeme + tür Tedarikçi / Diğer + yol Nakit /
  Havale-EFT / Kredi Kartı + Kapatılacak Fatura Otomatik. Gizliyken `expense` GÖNDERİLMEZ; yalnız kaydı işaretli olan ödemede fatura seçilirse `expense: false` gönderilir.
  Bilgi satırları: açık borç varsa "Bu caride açık borcunuz 3.000,00 TL; ödemenin 9.000,00 TL'si gider karşılığı yazılır." (kutu işaretlenince ve tarih değişince `open-payable`); borç yokken ve kutu işaretsizken "Bu ödeme açık bir borcu kapatmıyor. Gider ise
  kutuyu işaretleyin; işaretlemezseniz cari size borçlu (verilen avans) yazılır."; müşteride "Müşteriye ödeme iade ya da avans olarak yazılır."; "Net ödemeyi kaydeder; stopaj ve bordro için mali müşavirinize danışın." (Kira, Maaş ve Personel);
  "KDV'li faturanız varsa Fatura → Hizmet ve Gider Alışı ile girin; bu kutu KDV indirmez."
- **Çek / Senet formu** (hof-cheques.js:254 chequeForm, yön out): "Çekle gider ödemesinde önce Alacak Yaz ile borcu girin, sonra çeki verin."
- **Cari kartı satırı** (HA:555–558, ledgerRow :577): karşılıkta "Gider Karşılığı · Kira", düzelt / sil yok, **Ödemeyi Aç**; `avansLeft` olan ödemede **Karşılığını Yaz**.
- **Etiket** (ACC:2510): tür Tedarikçi / Diğer + satır elle girilmiş Ödeme → "Verilen Avans (Karşılığı Girilmedi)" ve `avans: true` (model.py:4616–4620; 2.5.2-IS-LISTESI:445). Çek / senet ve ciro avansı, POS İadesi, Müşteri, stok alış iadesi, POS komisyonu, Borç Yaz: "Tahsil Edilecek Borç" AYNEN. Tutar, gün,
  durum değişmez. Vade Takip, Nakit Akışı, takvim, PDF / Excel bu etiketi kendiliğinden alır (overview.mjs accountDueFlow :581 → dueLabelOf); `avans` alanı o akışa da eklenir.
- **Zil** (hof-alerts.js:582): "Tahsilat alınmadı"dan `due.avans` çıkar, hemen altına "Karşılığı Girilmedi" grubu. **Düğme** (hof-promises.js:193 account.pay): avansta "Tahsilat Gir" yerine **Karşılığını Yaz** (+ Cariyi Aç).
- **Vade Takip** (hof-overview.js:527 yön seçicisi): "Verilen Avanslar" seçeneği (`direction=avans`, PDF / Excel aynı) ve **Seçilenlerin Karşılığını Yaz** düğmesi → pencere: adaylar (kutu, cari, tarih, kalan, Gider Türü), Toplam, altta Yazılamayanlar.
- **Mobil** (client/mobil/yazma.js:113 openForm, :100 bilgiNotu): aynı kutu ve Gider Türü, varsayılan görünür gelir; not: "Açık borcunuz varsa önce o kapanır, kalanı gider yazılır."
- Ders 57: kutu "Kredi Kartına İade" kutusuyla, seçici "Ödeme Yolu" ile aynı hesaplanmış stilde.

### 2.6 Defter, raporlar
- Karşılık (GL:582 öncesi yeni dal, `source === "expense"`): B `expenseGl` / A CH, kaynak adı "Cari (gider karşılığı)"; KDV yok. Alacak Yaz `discount` ve açılış değil → B 611 / A CH.
- ACCOUNT_PLAN'a `611: gider("Satış İskontoları", "B")` — ad `fatura` paketinin S-MMI-3 işiyle aynı dosyada, tek elden yazılır.
- LED:114 satır okuması: `gl_reason` ana sorguya EKLENMEZ; :127–145'teki desenle yalnız dolu satırlar küçük sorguyla (kısmi dizin) okunur.
- Gider Raporu (report-center.mjs:2561): `source = 'expense'` satırları ay + tür + hesapla birleşir; yeni sütun "Gider Ödemesi" (adet), "Belge" yalnız fatura; KDV 0. EXPENSE haritasına salary eklenir.
- Ekstre / PDF / Excel / WhatsApp ekstresi / Tüm Cari Hareketleri: ad LA:102 `label`'dan gelir — LA'da `expense` kaynağı "Gider Karşılığı · <Tür>"; AL:14 ve :26 sorgularına `gl_reason` eklenir. Raporlarda ayrı iş yok.
- Kapı: ENTRY_SOURCES ve LINKED_SOURCES'a `expense`; LOCK_FIELDS'e ve kilit izine `gl_reason`, `expense_open_minor` (yalnız dolu satır; yeni `since` sürümüyle — var olan kilitler yanlış alarm vermesin).

### 2.7 Alacak Yaz (S-MMI-2, S-MMI-7)
- Müşteride **Neden** seçici: "İndirim / İskonto", "Diğer" (varsayılan). Düzelt'te de görünür; açılış satırında görünmez. Eski kayıt kendiliğinden değişmez.
- Yardım (HA:61 `credit` ve :60 `debt`): "Faturalı alım ve satışı Fatura'dan girin; Alacak Yaz / Borç Yaz faturasız düzeltme içindir (KDV ayrılmaz)." Bugünkü "(ör. alınan mal, hizmet faturası)" kalkar.
- Değersiz: POST'ta kind credit + carinin Değersiz satırı var + sonuç bakiyesi eksi + `writeOffOk` yok → 409 `credit-over-write-off`, `creditBalance` = SONUÇ bakiyesi. Cümle: "Bu caride Değersiz Alacak var; bu kayıt cariyi 500 TL alacaklı yapacak. Alacak
  gerçekten doğduysa onaylayın; değersiz yazılan alacağa ilişkin bir indirimse kaydetmeyin." Ekran sorar (**Yine de Kaydet** / Vazgeç), aynı istek kimliğiyle `writeOffOk: true` gönderir. Düzeltmedeki ret (SK-64) AYNEN.

## 3. Dosya tablosu
| Dosya | İşlev | Ne değişir | Başka paket |
|---|---|---|---|
| server/lib/migrations.mjs | göç 69 | §4'teki üç kolon + kısmi dizin | HEPSİ (tek göç, tek el) |
| server/lib/expense-payment.mjs (YENİ) | §2.2 | saf kural + küçük okumalar | — |
| OI | batchSettleInput :129, accountSettleInput :341 | iki çağrı satırı | para (DOĞRULANMADI) |
| ACC | addEntry, POST, PUT, DELETE, requireEntryRight, openDueItems, restoreEntry; 3 yeni uç | §2.3, §2.4 | — |
| AL :14, :26 · LA :93, :102 | satır okuma, kaynak ve ad | `gl_reason`; `expense` kaynağı | — |
| GL :203, :524–600 · LED :105–145 | 611, iki yeni defter dalı; küçük okuma | §2.6 | fatura (hesap adları, 780, ters kayıt), tablo |
| server/lib/integrity-scope.mjs, integrity.mjs | ENTRY_SOURCES, LINKED_SOURCES, LOCK_FIELDS, kilit izi | §2.6 | para, fatura (DOĞRULANMADI) |
| server/lib/receivable-aging.mjs | faturasız hareket sorgusu | §2.3 son satır | — |
| server/routes/report-center.mjs :2561 | Gider Raporu | §2.6 | tablo (aynı dosya), fatura (780) |
| server/routes/overview.mjs :581, :666 | `avans` alanı, `direction=avans` | §2.5 | — |
| server/lib/devir/plan-reader.mjs, preflight.mjs :504–598 | bilgi satırı | §4 | para (aynı dosyalar) |
| server/lib/mobile-write.mjs :30, :58 · client/mobil/yazma.js | iki alan; kutu | §2.4, §2.5 | — |
| HA, hof-promises.js, hof-alerts.js, hof-overview.js, hof-cheques.js | §2.5 | ekran | kucuk (DOĞRULANMADI) |
| docs/kilavuz (HTML + PDF) | 1 yeni hap bilgi | ders 42 | hepsi (tek el, sonda) |
Öbür paketlerin notları bu not yazılırken bitmemişti (yalnız tablo/tasarim.md başlamıştı); çakışma sütunu görev metnindeki paket kapsamından çıkarıldı.

## 4. Veri
| Tablo.kolon | Tür | Eski veri |
|---|---|---|
| `account_entries.gl_reason` | TEXT NOT NULL DEFAULT '' | '' → bugünkü defter |
| `account_entries.expense_open_minor` | INTEGER NOT NULL DEFAULT -1 | −1 → işaretsiz |
| `accounts.expense_default` | TEXT NOT NULL DEFAULT '' | '' → varsayılan kapalı |
Dizin: `account_entries(gl_reason) WHERE gl_reason <> ''`.
- **2.5.3 / 2.5.4 verisi:** hiçbir satır kendiliğinden değişmez; eski ödemelerin yalnız etiketi değişir.
- **Yıl Sonu Devri:** plan batchSettleInput'tan okur (plan-reader.mjs:895–935) → kapanmış çiftin yeni yıla taşınacak kalemi yoktur. Kısmen açık kalan alış (A dışı) kendi vadesiyle taşınır. Yeni yıldaki devir satırı düzenlenemez, karşılığı yazılamaz (`devir`).
  Çiftin iki satırı aynı tarihte olduğundan kesim günü ikisini ayırmaz.
- **S-PG-9 = B bilgi satırı:** olgu plan-reader'da toplanır, preflight.mjs `notice()` ile seviye "uyarir" yazılır; Devir ekranı (hof-devir.js:1113) ve Devir Raporu (report.mjs:225, 257) "Uyarılar"ı kendiliğinden basar. Devir DURMAZ. Metin: "Ahmet Yılmaz: 16.10.2026 tarihli
  9.000,00 TL ödemenin karşılığı girilmemiş; gider ise devirden önce Vade Takip'te Karşılığını Yaz ile kapatın." Birden çoksa adet + toplam + ilk 5 ad.
- **Devri Yenile:** arşiv yılındaki çift değişirse yeni yılın carisi aynı planla yeniden kurulur; yeni yılda yazılan çift korunan satırdır. Tablo kopyası genel; yeni kolonların taşındığı koşuyla gösterilmeli (DOĞRULANMADI). **Devri Geri Al:** eski dosya döner, ek iş yok.
- **Yedekten dönüş:** eski yedek açılınca göç 69 koşar. **Silinenler:** §2.3; eski yük varsayılanla döner. **Dönem Kilidi:** çift ödemenin tarihini taşır; tek denetim ikisine yeter. **İki şirket:** kolonlar şirketin kendi dosyasında; ortak durum yok.

## 5. Nasıl bozulur?
1. Karşılık yazılır, ödeme reddedilir (eksi kasa, benzer işlem, kilit) → yarım çift. 2. Düzeltmede A yeniden ölçülür ya da P − K'den türetilir. 3. Cari değişir, karşılık eski caride kalır. 4. Karşılık tek başına silinir. 5. Geri almada yalnız ödeme döner.
6. Kuyruk düzeltmesi withExtras'a konur → fatura Kalan'ı kuyruktan ayrılır. 7. Yaşlandırma ödemeyi yeni borç sanır. 8. Toplu pencere açıkken başka kullanıcı ödemeyi siler / fatura girer. 9. Aynı istek iki kez gider. 10. Eski istemci PUT'ta `expense` göndermez.
11. Cari türü sonradan Müşteri olur. 12. Ödeme tarihi kilitli döneme çekilir. 13. Kapı her Gider Ödemesi'nde tam denetime düşer (yavaşlık). 14. İndirim'in yönü Borç'a çevrilip geri alınır, 611 kalır. 15. Değersiz onayı cari değiştirilince eski onayla geçer.

## 6. Kabul hücreleri (bugün 05.11.2026; ekrandan girilir; "borçlu" = cari bize borçlu)
| # | Adımlar | Beklenen | Yanlış kod → sayı |
|---|---|---|---|
| H1 | Diğer türlü Ahmet Yılmaz (0500 111 22 33); 16.10 nakit Ödeme 9.000, kutu, Kira | bakiye 0; Kasa −9.000; 770 = 9.000; Vade Takip'te kalem yok | eski kod: bakiye 9.000; karşılık Kasa'ya da yazılırsa Kasa 0; türsüz: 770.90 = 9.000 |
| H2 | Tedarikçi; 01.10 Alacak Yaz 3.000; 16.10 Ödeme 12.000, Kira | bakiye 0; 770 = 9.000; 770.90 = 3.000; bilgi satırı 3.000 / 9.000 | bölme yok: 770 = 12.000, bakiye 3.000 alacaklı; işaretsiz: 9.000 borçlu |
| H3 | 01.10 Alacak Yaz 3.000; 20.10 Ödeme 3.000 (işaretsiz); SONRA 16.10 tarihli Ödeme 5.000, kutu | K = 2.000; bakiye 3.000 borçlu; avans kalemi 20.10 ödemesi 3.000 | A bugünkü görüntüden: K 5.000, bakiye 0 |
| H4 | H1 + aynı gün Borç Yaz 2.000 | bakiye 2.000; "Karşılığı Girilmedi" grubu 0 kalem; açık kalem Borç Yaz 2.000 | BM-PG-1 yok: grupta 1 kalem, 2.000 |
| H5 | H1 + 10.10 tarihli alış faturası 4.000 | bakiye 4.000 alacaklı; faturanın Kalan'ı 4.000 | bağsız: Kalan 0; yalnız withExtras: kart ile fatura ekranı farklı |
| H6 | H2'nin ödemesi 12.000 → 10.000 → 2.000 → 12.000 | karşılık 7.000 → yok → 9.000; bakiye 0 → 1.000 alacaklı → 0 | K sabit: 2.000 alacaklı; P − K'den türeten: son adımda karşılık 10.000, 1.000 alacaklı |
| H7 | H2'nin ödemesi T1'den boş T2'ye taşınır | T1 3.000 alacaklı; T2 0; 770 = 12.000 | A sabit: T2 3.000 borçlu, 770 = 9.000; karşılık T1'de kalır: T1 12.000 alacaklı |
| H8 | H2'nin ödemesi silinir, Silinenler'den geri alınır | silince: 3.000 alacaklı, Kasa 0, Silinenler 1 öğe; geri alınca H2'nin aynısı | yalnız ödeme silinir: 12.000 alacaklı; yalnız ödeme döner: 9.000 borçlu |
| H9 | H1'de karşılık satırı: ekranda ve doğrudan istekle sil / 100 yap | düğme yok, "Ödemeyi Aç" var; 409 `expense-linked`; bakiye 0 | silinirse 9.000 borçlu; düzeltilirse 8.900 borçlu |
| H10 | Kilit 31.10. Toplu: Diğer 10.10 ödeme 4.000; Diğer 05.11 ödeme 2.500; Tedarikçi 05.11 çek avansı 1.500; Müşteri 05.11 ödeme 700 | yazılan 1 / 2.500; yazılamayan 3, üç ayrı neden cümlesi | kilit aşılır 6.500; çek yazılır 4.000; müşteri yazılır 3.200 |
| H11 | Diğer 16.10 Ödeme 9.000 (işaretsiz); 20.10 Alacak Yaz 2.000; Karşılığını Yaz | karşılık 7.000, tarihi 16.10; bakiye 0 | brüt: 9.000, 2.000 alacaklı; bugünün tarihi: 05.11 |
| H12 | Tedarikçide şüpheli 1.000; Ödeme 500, kutu | 770 = 500; şüpheli 1.000; bakiye 1.000 | işaretsiz: 1.500; şüpheliden düşen: 500 |
| H13 | Diğer; 01.09 Borç Yaz 2.000; 16.10 Ödeme 9.000, kutu; Alacak Yaşlandırma | 2.000, 65 günlük dilimde | ödeme satırı sayılırsa 2.000, 20 günlük dilimde |
| H14 | H1 + Kira gider faturası 1.000 + KDV 200; Gider Raporu | Kira 10.000; KDV 200; Belge 1; Gider Ödemesi 1; toplam = satırlar | yok sayan: 1.000; KDV dahil: 10.200; Belge 2 |
| H15 | H1 + başka Diğer cariye 20.10 işaretsiz 5.000; Yıl Sonu Devri 31.12.2026; Devri Yenile | bilgi satırı 1 kalem 5.000; devir tamamlanır; yeni yılda yalnız 5.000; yenilemeden sonra aynı | çift ayrı taşınır: 14.000 borç + 9.000 alacak satırı |
| H16 | Müşteride Alacak Yaz 1.750 "İndirim / İskonto" ve 400 "Diğer" | 611 = 1.750; 770.90 = 400; Gelir Tablosu Satış İndirimleri 1.750 | eski kod: 770.90 = 2.150; hepsi 611: 2.150 |
| H17 | H16'nın 1.750'si silinir + geri alınır; sonra yönü Borç'a, yeniden Alacak'a çevrilir | geri alınca 611 = 1.750; çevrimden sonra 611 = 0, 770.90 = 2.150 | geri alma kolonu unutur: 611 = 0; neden sıfırlanmaz: sonda 611 = 1.750 |
| H18 | Müşteri satış 1.000, tamamı Değersiz; yeni Borç Yaz 200; Alacak Yaz 500 → Yine de Kaydet | soruda "300 TL alacaklı"; sonra 300 alacaklı; B 770.90 / A 120 = 500 | eski kod: soru yok; tutarı yazan: "500 TL"; ret: bakiye 200 borçlu |
| H19 | H18'de Vazgeç; ardından Değersiz'i olmayan caride Alacak Yaz 500 | ilki 200 borçlu, satır yok; ikincisi sorusuz 500 alacaklı | önce yazan: 300 alacaklı; her caride soran: ikinci cari 0 |
| H20 | H1'de "hep işaretli gelsin"; telefondan aynı cariye Ödeme 1.250 | kutu işaretli, Kira; bakiye 0; 770 = 10.250 | alan mobilde düşer: 1.250 borçlu |

**Kâhin.** Kural hazır, kâhine dokunulmaz. Bu işi bekleyenler: cari gp01, gp02, gp03 (ve yalnız etiketle d17, d18, d22, d23, d26, d33, d38, d63–d66, c14a, c14e, rastgele); muhasebe gp01–gp05-b15, rastgele-1, 2, 3, 7. Komutlar: `npm run test:kahin-cari`, `npm run test:kahin-defter`.
Kod girince kendiliğinden yeşermez: sürücüler `gider` alanını programa göndermiyor (test/bagimsiz/cari/kos.mjs:1404, 1487; muhasebe-surucu/program.mjs:528–537). BILINEN.json'daki 620 kaydın 601'i bu işindir; kapanan kayıt listede kalırsa koşu kırmızıdır → liste aynı commit'te yenilenir.

## 7. Komşular (`git grep -l -- "<desen>" -- test | wc -l`)
"Tahsil Edilecek Borç" 49 · "Alacak Yaz" 92 · "Gider Raporu" 8 · account_entries 292 · `batchSettleInput\|accountSettleInput\|obligation-input` 24 · `ACCOUNT_PLAN\|general-ledger` 47 · `restoreEntry\|account-entry` 28 · `user_version\|LATEST_VERSION` 93 · `mobile-write\|mobil/yazma` 6.
Zorunlu: bütün mutabakat ve güvenilirlik testleri (ders 60), sema-kapisi-bs7 + geri yükleme (ders 10), banka-210-kapi-kapsam ve banka-210-gg-kapi, supheli-degersiz-m2t5-251, cari-vade-245, cari-hareket-249, mobil-yazma-247, `npm run test:kahin-mobil-yazma`, yazim-duzeni, ders 58 dosyaları.
Alacak Yaşlandırma'yı dosya adıyla anan test YOK (0) → H13 kalıcı test olmalı. e2e: pil-karti-245, cari-vade-245, tyk-tur2a-250, senaryo-211.

## 8. Hız
Ek yük doğan istekler: cari listesi / Vade Takip / takvim (toplu kuyruk girdisi: bellekte tek geçiş), cari kartı, ekstre, Büyük Defter okuması (+1 dizinli küçük sorgu), Alacak Yaşlandırma (+1 sorgu), Gider Raporu (+1 sorgu), Ödeme kaydı (kutuluysa tek carinin kuyruğu bir kez).
Toplu uç kuyruğu bir kez kurar, kalem başına kurmaz (ders 47). Asıl tuzak kapı kapsamıdır (madde 1.6): önceki okumada tam denetim 100 bin satırda ~1 sn. 100 bin satırlık kopyada önce / sonra ölçülecekler: bu istekler + 500 kalemlik toplu yazma. Ölçüm YAPILMADI.

## 9. Kodu görmeyenlere girdi
Mevcut kural metinleri yeterli; yeni kâhin bakımı gerekmez. Eklenmesi istenebilecek cümleler (kod bittikten sonra, tek bakımda):
- Ödemenin açık borca giden kısmı ödeme gününün sonundaki görüntüyle bir kez ölçülür; tutar düzeltmesinde değişmez, cari değişince yeni caride yeniden ölçülür.
- Müşteride Karşılığını Yaz yazılamaz. Çek / senetle ödemenin karşılığı buradan yazılmaz. Şüpheli pay açık borç sayılmaz.
- Müşterinin Alacak Yaz kaydında neden İndirim / İskonto ise 611, değilse 770.90; KDV ayrılmaz. Değersiz Alacak'lı cariyi alacaklı yapan yeni Alacak Yaz onayla kaydedilir, defteri değişmez.

## 10. Bölünme ve süre
0. Ortak zemin (tek el): göç 69 + GL hesap planı satırları — `fatura` ile aynı commit; önce bu girer.
1. **Sunucu ajanı:** §3'ün server/ satırları + birim testleri + H1–H19'un API hâli. Devir dosyaları `para` birleştikten sonra, son adım.
2. **Ekran ajanı:** client/ satırları + e2e + kılavuz metni; §2.4 sözleşmesiyle 1 ile AYNI ANDA başlar, e2e'si 1 birleşince koşar. İki ajanın ortak dosyası yok.
3. **Köprü ajanı** (kâhin sürücüleri + BILINEN.json): 1'den sonra; program kodu yazmaz.
Süre (ajanın yazma hızından, ~7 sn / 1.000 sözcük parçası; varsayım 1: ~200 bin, 2: ~150 bin, 3: ~60 bin): yazma sırasıyla ~0,4 / ~0,3 / ~0,1 ajan saati. Test, e2e, kuyruk bekleme ve dar kontrol bunun DIŞINDA; süreleri ölçülmedi, takvimi onlar belirler.
Sıkışırsa düşecekler, sırayla: "Bu caride hep işaretli gelsin", Vade Takip'teki "Verilen Avanslar" süzgeci. Mobil kutu ve toplu yazma kullanıcı kararıdır (S-PG-7, S-PG-6): ancak kullanıcıya sorularak düşer. Para kuralları, BM-PG-1 ve kapı kapsamı düşmez.

## 11. SORULAR
**S-GO-1 — Faturaya bağlı ödemenin fazlası için Karşılığını Yaz.** Fatura 1.000, ona bağlı ödeme 1.500 → 500 avans kalır. Kararlar yalnız kutuyu bağlı ödemede yasaklar; sonradan yazım için kural yok.
A (öneri) Yazılamayanlar'da kalır: "Bu ödeme bir faturaya bağlı; fazlası giderse Kapatılacak Fatura'yı Otomatik yapıp yeniden deneyin." → bakiye 500. B 500 gider yazılır → bakiye 0, 770 = 500. C Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır). Yaygın programlarda (GÖRÜŞ, belge
okunmadı): fazla ödeme avans kalır, gider ayrı fişle yazılır.
**S-GO-2 — Verilen avans yüzünden Ödeme Hatırlatma.** Türü "Diğer" olan ev sahibine ödenen, karşılığı girilmemiş 9.000 kira Gecikmiş Borç sayılır; WhatsApp'tan "9.000 TL gecikmiş borcunuz var" gidebilir (madde 1.9; okuma, koşuyla denenmedi).
A (öneri) Etiketi "Verilen Avans (Karşılığı Girilmedi)" olan kalem hatırlatmaya sayılmaz; yalnız avansı olan "Gecikmiş Borç Yok" diye elenir; cari kartındaki sayı değişmez. Kâhinin hatırlatma kuralı da değişir. B Bugünkü gibi gider. C Uç durum böyle kalsın (BİLİNEN SINIR olarak
yazılır). Yaygın programlarda (GÖRÜŞ): verilen avans müşteri alacağı hatırlatmasına girmez.
**Soru değil, kullanıcıya GÖSTERİLECEK yorumlar:** H3 (geriye tarihli gider ödemesi eski borcu kapatır, sonraki ödeme avansa döner — kural kâhinde yazılı); POS İadesi avansına Karşılığını Yaz verilmez (kutu yasağından türetildi); işaretsizken kutu işaretlemek Karşılığını Yaz gibi ölçer;
devirden gelen avans kaleminin etiketi "Tahsil Edilecek Borç" kalır (tutar aynı; BİLİNEN SINIR önerisi).

## 12. DOĞRULANMADI / OKUNMADI
- Koşulan tek şey saf kuyruk denemesi (`go/dene-cift.mjs`, çıkış 0). Programın kendisiyle hiçbir hücre denenmedi; H1–H20 beklenenleri karar metninden elle hesaplandı.
- Mobil cari yanıtında `type` alanı; Devri Yenile'nin yeni kolonları taşıması; ledger-rule-249'un (dondurulmuş eski kural) `expense` satırına etkisi. (Alacak Yaşlandırma carileri tür süzmeden okur: report-center.mjs:2090 — H13 geçerli; yaşlandırma carileri okundu.)
- hof-invoices.js'in içinden açılan Ödeme penceresi ve tahsilat takvimi kartının düğmeleri okunmadı. plan-transfer.mjs:123 bağsız Ödeme'yi brüt iade sayıyor; Gider Ödemesi'yle birlikte davranışı denenmedi.
- Yaygın programların belgeleri okunmadı; ilgili satırlar GÖRÜŞ'tür.
