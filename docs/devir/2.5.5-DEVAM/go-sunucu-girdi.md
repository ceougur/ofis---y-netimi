# go-sunucu — İŞ EMRİ (2.5.5; Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı — SUNUCU)

Tek kaynağın bu dosya ve `go-sozlesme.md`'dir (istek / yanıt / kod / cümle AYNEN oradan). Ekranı `go-ekran` aynı anda yazar; `client/` klasörüne girme. Başlangıç: `t255-zemin`. Satır numaraları 2.5.4 ağacından; kaymışsa işlev adıyla bul.
Zeminde HAZIR: göç 69'un üç kolonu, 611 hesabı, `server/lib/expense-pairs.mjs`'teki `withoutExpensePairs` (boş gövde: aynı diziyi döndürür) ve onu çağıran iki yer. `server/lib/obligation-input.mjs`, `obligation-queue.mjs`, `invoice-settle.mjs`, `migrations.mjs`'e GİRME.

## 1. KARARLAR
Kullanıcı (02.12.2026, "önerilerini uygula"; 03.12.2026, "ÖNERİLERİNİ UYGULA"; 04.12.2026, "ÖNERİNİ UYGULA BEKLEYEN SORUN İÇİN"; 23.12.2026, "Hepsinde öneri"):
- **S-PG-1** Gider türü listesi = faturadaki liste + Maaş ve Personel; Demirbaş, Banka Masrafları, POS Komisyonları yok; karşılık türün hesabına (Kira 770, Reklam 760), Diğer Giderler 770.90. **S-PG-2** Gider Raporu bu karşılıkları türüyle gösterir; belge sayısı ayrı, KDV 0.
- **S-PG-3** Açık borç varken otomatik bölme: önce açık borç kapanır, kalanı gider karşılığı olur. **S-PG-8** Düzeltmede bölünme korunur: açık borca giden kısım SABİT, karşılık = yeni tutar − o kısım (en az 0).
- **S-PG-5** Toplu yazma ÖDEMENİN tarihiyle; kilitli dönemdeki kalem yazılamayanlarda kalır. **S-PG-6** Sonradan yazım kalemin KALANI kadar; etiket "Verilen Avans (Karşılığı Girilmedi)"; sayılar değişmez. **S-PG-7** Mobilde de var.
- **S-PG-9 = B** Devir ön denetiminde bilgi satırı, devir DURMAZ; devirden sonra arşiv yılının ödemesine karşılık yazılmaz.
- **S-KS35-3** Müşteri carisinde yazılamaz. **S-KS35-4** Ödemenin carisi değişince açık borca giden kısım YENİ caride yeniden ölçülür. **S-KS35-5 = B** Şüpheli pay "ödenecek" tarafına girmez; şüpheli kayıt Gider Ödemesi'nden etkilenmez.
- **S-DKKCSE-1** Çek / senetle (ciro dahil) yapılan ödemenin karşılığı buradan yazılmaz. **S-255-6** Karşılığı girilmemiş ödeme Ödeme Hatırlatma'ya ve toplu gecikmiş borç iletisine sayılmaz; cari kartındaki Gecikmiş Borç DEĞİŞMEZ. **S-255-14** WhatsApp ekstre iletisinin "Vadesi geçen" satırına da sayılmaz.
- **S-MMI-2** Müşterideki Alacak Yaz'a Neden: İndirim / İskonto → 611; Diğer (varsayılan) → 770.90; KDV satırı yok; eski kayıt değişmez. **S-MMI-7** Değersiz'li cariyi alacaklı yapan yeni Alacak Yaz onayla kaydedilir, defteri aynıdır.

Baş mimar (kullanıcıya gösterilir): karşılık yalnız KENDİ ödemesini kapatır, ikisi borç sırasının girdisinden birlikte çıkar (BM-PG-1) · işaretsiz ödemede kutuyu sonradan işaretlemek tek kalemlik Karşılığını Yaz'dır · işaretli ödemede yeniden avans doğarsa var olan karşılık BÜYÜR ·
faturaya bağlı ödemenin fazlası yazılmaz · çekle verilen avans da aynı etiketi taşır · tür sonradan Müşteri olursa çift durur, 611 kalır · müşteriden müşteriye taşınan Alacak Yaz nedenini korur · **defter kuralının sürüm numarası YÜKSELMEZ** (3.8'deki kilit izi tanımının sürümü ayrı şeydir, o yükselir).

## 2. BUGÜN NASIL (ACC = server/routes/accounts.mjs)
- Cari satırının tek yazıcısı `addEntry` ACC:1168 (kimliği ve `created_at`'i kendi üretir). Uçlar: POST ACC:1507, PUT ACC:1547 (güncel satır `prepare` içinde yeniden okunur), DELETE ACC:1653; üçü de `bank.post` ile tek işlem. Satır okuması `entryOf` ACC:1401, kaynak denetimi `requireEntryRight` ACC:1410, geri alma `restoreEntry` ACC:2644.
- Borcu olmayan cariye ödeme avans kalemi olur (`openDueItems` ACC:2490; etiket TEK yerde ACC:2510 "Tahsil Edilecek Borç"). Kuyruk kaleminde `side`, `kind`, `origin`, `lineKind`, `lineId`, `remaining`, `doubtful` vardır (obligation-queue.mjs:1911).
- Satır kaynağı → `origin` ve ad: server/lib/accounts.mjs:93–102; bilinmeyen kaynak "account" sayılır. Satır sorguları server/lib/account-lines.mjs:14 (tek cari) ve :26 (toplu).
- Alacak Yaz B 770.90 / A cari hesabı (general-ledger.mjs:578–586); defter satırları routes/ledger.mjs:113, az satırda dolu kolon için küçük ikinci sorgu kalıbı :127–145.
- Kapı: `ENTRY_SOURCES` integrity-scope.mjs:72 — tanınmayan kaynak TAM denetime düşürür (:211). `LOCK_FIELDS.account_entries` :62. Kilit izi girdileri integrity.mjs:158+, `LOCK_SQL_VERSION` :154 ("2.5.2").
- Şüpheliye yüklenen alacaklar: bank/doubtful.mjs:140 yalnız `source <> 'invoice'` süzer → yeni kaynak tahsilat gibi girer. Yevmiye tarafının ikizi `doubtful: { skip: true }` işaretidir (doubtful-gl.mjs ~:326).
- Alacak Yaşlandırma `account_entries`'i doğrudan okur (receivable-aging.mjs:110, `kind IN ('debt', 'out')`). Ödeme Hatırlatma `totals.overdueDebt`'i okur (whatsapp/queue.mjs:158, 162, 577, 1885; routes/whatsapp.mjs'teki alıcı listesi).

## 3. YAPILACAK
**3.1 Kolonlar.** `account_entries.expense_open_minor` (kuruş): −1 = işaretsiz; ≥ 0 = Gider Ödemesi ve A. `account_entries.gl_reason`: işaretli ödemede ve karşılığında gider türü kodu; müşterideki Alacak Yaz'da `discount`; öbür satırda ''. `accounts.expense_default`: '' ya da kod.
Karşılık satırı: `kind 'credit'`, `source 'expense'`, `source_id` = ödemenin kimliği, tarih ve açıklama ödemeninki, `method`, `fin_ref`, `event_id`, makbuz no boş, `expense_open_minor` −1, `created_at` = ödemeninkinden 1 ms ÖNCE (ekstre önce karşılığı gösterir).

**3.2 `server/lib/expense-pairs.mjs`** (saf; yalnız invoice-math.mjs'i içe aktarır): `EXPENSE_CHOICES` (sözleşme §2 sırası; ad ve hesap `EXPENSES`'ten, `salary` → 770; `EXPENSES` DEĞİŞMEZ) · `expenseLabel(code)` · `expenseGl(code)`: 760 / 770 ana hesap, `other` ve '' → 770 / 770.90 ·
`withoutExpensePairs(lines)`: `origin 'expense'` satır çıkar; `sourceId`'si aynı dizide bulunan Ödeme satırının borcu o tutar kadar azalır (0 kalırsa o da çıkar; satır kopyalanır, girdi değişmez). Karşılık yoksa AYNI dizi nesnesi döner. Ödemesi dizide bulunmayan karşılık olduğu gibi kalır.

**3.3 `server/lib/expense-payment.mjs`** (YENİ; ölçüm ve çift yazımı buraya, ACC'ye yalnız çağrı):
- `openPayableAt(accountId, date, exceptId)`: carinin `ledgerLines` satırlarından tarihi ≤ date olanlar, `exceptId` ödemesi ve onun karşılığı hariç → `accountSettleInput(accountId, satırlar, date)` → `offsets` da tarihi ≤ date → `withExtras(…, obligationExtras(accountId), accountId)` → `buildObligations` → `side === "payable"` kalemlerin `remaining` toplamı (kuruş).
  Hepsi `createObligationInput`'un dışa açtığı işlevlerdir; o dosyayı değiştirme. İşlem içinde de doğrudan bu yol (önbellekli `allObligations` işlem içinde okunmaz).
- `openAdvanceOf(accountId, paymentId)`: bugünkü `accountInput(accountId, bugün)` kuyruğunda bu ödemenin kaleminin `remaining`'i (yoksa 0).
- `isAdvanceItem(item, { type, posRefund })` — TEK tanım, her yer bunu çağırır: tür Tedarikçi / Diğer · `side "receivable"` · `kind "payment"` · (`origin "account"` ve `lineKind "out"` ve POS İadesi değil) ya da `origin "cheque"`. POS İadesi ölçütü ACC:187 `posRefundRemaining`'dekiyle aynı (kartla ödeme, elle, `fin_ref` bir POS kaydı, bağsız).
- `writePair` / `removePair`: ödemenin karşılığını kurar, günceller ya da siler (`source = 'expense' AND source_id = ?`); her değişiklik `audit(user, "account.entry.expense", <ödeme>, { accountId, amount, open, code, op })`.

**3.4 Kaydet (POST).** Girdi denetimi: kutunun koşulu (sözleşme §1), hatalar §6. `write` içinde: `addEntry`'ye `id`, `createdAt`, `glReason`, `expenseOpenMinor` (varsayılanlar bugünkü davranış). A = min(P, `openPayableAt(cari, ödeme tarihi)`), K = P − A; K > 0 ise önce karşılık sonra ödeme. Kasa / banka / kilit / benzer işlem reddi ikisini de geri alır.
`expenseDefault` geldiyse ve değer değişiyorsa aynı işlemde yalnız `UPDATE accounts SET expense_default = ? WHERE id = ?` (`updated_at`'e dokunma). `expense_default`'u `ACCOUNT_SQL`'e (ACC:121) ve server/lib/db.mjs:104 bilgi alanları listesine ekle (yoksa cari yazımı mutabakat kapısını tetikler).

**3.5 Düzelt (PUT).** ÖNCE ödeme satırı yeni tutar / tarih / cari ile yazılır, SONRA ölçülür; hepsi aynı `write` içinde; Değersiz denetimi (`writeOffGuard.check()`) çiftin iki satırı da yazıldıktan sonra BİR kez.
| Önceki | İstek | Sonuç |
|---|---|---|
| işaretli | `expense: false` | karşılık silinir; −1 ve '' |
| işaretli | yok ya da `true`, cari aynı | A SABİT (P < A olsa da saklanan A değişmez); K = max(0, P − A); tarih, açıklama, tür karşılığa da yazılır; K 0 olunca satır silinir, yeniden > 0 olunca açılır |
| işaretli | yok ya da `true`, cari değişti | A = min(P, `openPayableAt(yeni cari, yeni tarih, bu ödeme)`); karşılık yeni cariye taşınır |
| işaretsiz | `true`, cari aynı | K = `openAdvanceOf` (yeni satırla ölçülür), A = P − K |
| işaretsiz | `true`, cari değişti | cari değişen satırdaki gibi, yeni caride |
| işaretsiz | yok ya da `false` | bugünkü davranış |
İşaretli kalacak ödeme Müşteri carisine TAŞINIYORSA 409 `expense-customer`; fatura / iade bağı alıyorsa ve `expense: false` gelmediyse 409 `expense-linked-doc`. Türü sonradan Müşteri olmuş caride (cari değişmeden) işaretli ödeme düzeltilebilir.
`entryOf`'un SELECT'ine `gl_reason AS glReason`, `expense_open_minor AS expenseOpen` eklenir (Düzelt'in öncekisi ve Silinenler yükü buradan gelir).

**3.6 Sil, geri al, tek başına karşılık.** `requireEntryRight`: `source 'expense'` → 409 `expense-linked` + `paymentId`. DELETE: önce karşılık, sonra ödeme; Silinenler'de TEK öğe, yükte `glReason`, `expenseOpen` ve K > 0 ise `expense: { id, amount, createdBy, createdAt }`; açıklama boşsa ayrıntı "Gider Ödemesi". Değersiz denetimi iki silmeden sonra bir kez.
`restoreEntry`: ödeme `gl_reason` ve `expense_open_minor` ile, karşılık yükteki aynı kimlik / tutar / yazım anıyla döner (Alacak Yaz'ın nedeni de böyle döner). Eski sürümün yükünde alan yoksa '' ve −1.

**3.7 Üç yeni istek** (sözleşme §5): statik adresler `/:id`'den ÖNCE kaydedilir (ACC ~:1857). Adaylar ve toplu yazma bütün carilerin kuyruğunu BİR kez kurar (`allObligations`; tek kalemde yalnız o cari), kalem başına kuyruk ya da sorgu YOK. Aday kümesi: `side "receivable"`, `kind "payment"`, (`origin "account"` + `lineKind "out"`) ya da `origin "cheque"` olan HER carinin kalemi
— Müşteri ve POS İadesi de listeye girer, nedeniyle yazılamaz. Neden sırası: `devir` (devrin yazdığı satır ya da tarih ≤ devredilen son gün) → `customer` (S-KS35-3: çekle ödenen Müşteri'ye de "Müşteri carisi" denir) → `cheque` → `locked` → `linked` (fatura ya da iade bağı) → `pos` → `closed`.
Yazım: işaretsizde K = kalan, A = P − K, tür kodu; işaretlide K' = K + kalan, A' = P − K' (var olan satır büyür, yoksa açılır; tür istekteki kod olur). Karşılığın tarihi ödemenin tarihidir. Kalan ekrandaki `amount`'tan farklıysa ya da hareket yoksa 409 `expense-stale`, hiçbiri yazılmaz. `bank.post` ile bir işlem, istek kimliği kapsamı "account.expense.offsets".
"kadar" eki yılın okunuşuna uyar (2025'e, 2026'ya, 2027'ye, 2029'a, 2030'a): son haneden küçük bir tablo.

**3.8 Defter ve kapı.** general-ledger.mjs `row.kind === "debt" || "credit"` dalından ÖNCE: `source === "expense"` → B `expenseGl(glReason)` / A cari hesabı, kaynak adı "Cari (gider karşılığı)", `doubtful: { skip: true }`. Alacak Yaz, `glReason 'discount'`, açılış değil → B 611 / A cari hesabı (cari türüne bakılmaz: kayıt yazıldığı nedenle kalır). KDV satırı yok.
routes/ledger.mjs: `gl_reason` ana sorguya EKLENMEZ; :127–145 kalıbıyla yalnız `gl_reason <> ''` satırları aynı süzgeçle okunur. bank/doubtful.mjs:140 → `e.source NOT IN ('invoice', 'expense')`. **Bu süzgeç ile yevmiyedeki `skip` AYNI commit'te girer.**
integrity-scope.mjs: `ENTRY_SOURCES` ve `LINKED_SOURCES`'a `expense`; `LOCK_FIELDS.account_entries`'e `gl_reason`, `expense_open_minor`. integrity.mjs: yeni girdi `account_expense_lock` (requires iki kolon, since "2.5.5", `SELECT id, gl_reason, expense_open_minor … WHERE (gl_reason <> '' OR expense_open_minor >= 0) AND date <= ?1 ORDER BY id`), `LOCK_SQL_VERSION` → "2.5.5".

**3.9 Okuyanlar.** account-lines.mjs :14 ve :26'ya `gl_reason AS glReason`; :14'e ayrıca `expense_open_minor AS expenseOpen`. accounts.mjs:93–102: `expense` → `origin "expense"`, ad "Gider Karşılığı · <Tür>" (ekstre, PDF, Excel, Tüm Cari Hareketleri adı buradan alır).
Cari kartı (`detail` ACC:222): `expenseDefault`, `expenseTypes`, `glReason`, `expense`, `avansLeft` (sözleşme §4; kuyruk ikinci kez KURULMAZ, var olan `tyk`'den). Etiket ve `avans` ACC:2510'da `isAdvanceItem` ile; satır sorgusuna `a.type`, `e.method`, `e.fin_ref`, bağ kolonları eklenir. `accountDueFlow` (overview.mjs:581) `avans` ve `entryId`'yi taşır; `direction=avans` süzgeci ekran, PDF (alt başlık "Verilen avanslar") ve Excel'de.
Alacak Yaşlandırma: ödeme satırının tutarı karşılığı kadar düşülür, 0 ise satır atlanır; ek küçük sorgu yalnız `source = 'expense'` satırı varsa. Gider Raporu (report-center.mjs:2561): karşılıklar ay + tür + hesapla birleşir; "Belge"den sonra yeni sütun "Gider Ödemesi" (adet), Belge yalnız fatura sayar, KDV 0, "Maaş ve Personel" adı eklenir; Toplam = satırlar.

**3.10 Ödeme Hatırlatma.** `detail` ve `waFacts` (ACC:365) toplamlarına `reminderDebt`, `reminderDebtCount`, `reminderSince`: `tyk.overdue(bugün).items`'tan `isAdvanceItem` olanlar çıkarılmış toplam / adet / en eski vade. `overdueDebt*` aynen. whatsapp/queue.mjs `overdueOf`, `overdueReadable` ve routes/whatsapp.mjs alıcı listesinin `overdue` alanı bunları okur; `overdueUndated` aynı süzülmüş kümeden.
routes/whatsapp.mjs:146'daki TEK `overdue` değeri iki yeri besler — alıcı alanı (:164) ve `statementText`'in "Vadesi geçen" satırı (:167); ikisi de `reminderDebt`'i okur (S-255-6, S-255-14; sözleşme §8). Tedarikçide bugünkü gibi 0 (OH-3 = A). Ekstre iletisinin öbür satırları değişmez.

**3.11 Neden ve Değersiz.** `reason` kuralı sözleşme §3; POST'ta yalnız Müşteri + Alacak Yaz + açılış değil, dolu ve başka durumda 400 `reason-invalid`. PUT: yön Borç'a dönerse ''; kayıt Müşteri olmayan cariye taşınırsa ''; yeni cari de Müşteri ise istekte `reason` yoksa kayıtlı neden KORUNUR, varsa o yazılır.
POST, kind `credit`, carinin `source 'doubtful'` satırı var, `writeOffOk` yok: satır yazıldıktan sonra `ledgerBalanceMinor` < 0 ise 409 `credit-over-write-off` (işlem geri alınır), `creditBalance` = sonuç alacağı. Düzeltme ve silmedeki bugünkü ret AYNEN.

**3.12 Mobil.** mobile-write.mjs `odeme` rotasına (:58) `expense`, `expenseCode`; `FLAGS`'e (:30) `expense`. `expenseDefault` kapalı kalır.

**3.13 SON ADIM — DEVİR BİLGİ SATIRI (S-PG-9 = B). `para-1` ana dala girmeden BAŞLAMA; ayrı commit.** plan-reader.mjs'te cari başına kurulan devir günü kuyruğunun kalemlerinden (~:917) `isAdvanceItem` olanlar toplanır (ikinci kuyruk yok); preflight.mjs'te `gelenKutusu` bildirimi (:533) kalıbıyla `notice()`:
kod `karsiligi-girilmemis`, başlık "Karşılığı Girilmemiş Ödeme"; tek kalemde neOldu "Ahmet Yılmaz: 16.10.2026 tarihli 9.000,00 TL ödemenin karşılığı girilmemiş"; birden çoksa adet + toplam + ilk 5 ad; neden "Gider ise devirden sonra bu ödemenin karşılığı yazılamaz; yeni yılda carinin borcu görünür";
neYapmali "Gider ise devirden önce Vade Takip'te Karşılığını Yaz ile kapatın", listede çek / senetle ödenmiş kalem varsa "Çek / senetle ödediyseniz borcu Alacak Yaz ile girin", kilitli dönemde kalan kalem varsa "Önce Dönem Kilidi'ni kaldırın", "Gerçekten avanssa bir şey yapmayın; devir sürer"; nereye `DEVIR_TARGETS.cari`. Devir DURMAZ. Kapanmış çiftin yeni yıla taşınacak kalemi olmamalı.

## 4. DOKUNULMAZ
Borç sırası ve fatura kapama kuralları · Tedarikçi / Diğer dışındaki etiketler · `overdueDebt*` sayıları · `EXPENSES` (fatura listesi) · Düzelt / Sil'deki Değersiz reddi · Mahsup Et adayları (`source = ''` ister, karşılık kendiliğinden aday olmaz) · defter kuralının sürüm numarası, `ledger-rule-249` · eski kayıtlar (hiçbiri kendiliğinden değişmez).

## 5. KABUL HÜCRELERİ (bugün 05.11.2026; elle hesap; "borçlu" = cari bize borçlu)
| # | Adım | Beklenen | Yanlış kod → sayı |
|---|---|---|---|
| 1 | Diğer; 16.10 nakit Ödeme 9.000, kutu, Kira | bakiye 0; Kasa −9.000; 770 = 9.000; Vade Takip'te kalem yok | işaretsiz: 9.000 borçlu; türsüz: 770.90 |
| 2 | Tedarikçi; 01.10 Alacak Yaz 3.000; 16.10 Ödeme 12.000, Kira | A 3.000, K 9.000; bakiye 0; Yevmiye'de 770 (alt hesapsız) 9.000, 770.90 3.000; Mizan 770 = 12.000 | bölme yok: K 12.000, 3.000 alacaklı, Mizan 15.000 |
| 3 | 01.10 Alacak Yaz 3.000; 20.10 işaretsiz Ödeme 3.000; sonra 16.10 tarihli Ödeme 5.000, kutu | K 2.000; 3.000 borçlu; avans 20.10 ödemesinde 3.000 | bugünkü görüntüden ölçen: K 5.000, bakiye 0 |
| 4 | 1 + aynı gün Borç Yaz 2.000 | 2.000 borçlu; avans kalemi yok, açık kalem Borç Yaz 2.000 | çift ayıklanmamış: avans 2.000 |
| 5 | 1 + 10.10 tarihli alış faturası 4.000 | 4.000 alacaklı; faturanın Kalan'ı 4.000 | ayıklanmamış: Kalan 0 |
| 6 | 2'nin ödemesi 12.000 → 10.000 → 2.000 → 12.000 | K 7.000 → yok → 9.000; bakiye 0 → 1.000 alacaklı → 0 | A'yı P − K'den türeten: sonda K 10.000, 1.000 alacaklı |
| 7 | 2'nin ödemesi boş T2 carisine taşınır | T1 3.000 alacaklı; T2 0; K 12.000; Mizan 770 = 15.000 | A sabit: T2 3.000 borçlu |
| 8 | 2'nin ödemesi silinir, geri alınır | silince 3.000 alacaklı, Silinenler 1 öğe; dönünce 2'nin aynısı | yalnız ödeme döner: 9.000 borçlu |
| 9 | 6'da ödeme 2.000 iken (K 0) sil + geri al + 12.000 yap | K 9.000, bakiye 0 | işareti unutan: 9.000 borçlu |
| 10 | 1'in karşılığını doğrudan istekle sil / 100 yap | 409 `expense-linked`; bakiye 0 | 9.000 / 8.900 borçlu |
| 11 | 16.10 işaretsiz 9.000; 20.10 Alacak Yaz 2.000; Karşılığını Yaz | K 7.000, tarihi 16.10; bakiye 0 | brüt: 2.000 alacaklı |
| 12 | 2 + 01.10 Alacak Yaz silinir; Karşılığını Yaz | önce avans 3.000; sonra TEK karşılık 12.000, bakiye 0 | reddeden: 3.000 borçlu; ikinci satır açan: sil + geri al sonrası 3.000 borçlu |
| 13 | 16.10 işaretsiz 9.000; 20.10 alış 4.000; Karşılığını Yaz; ödeme 6.000 yapılır | K 5.000 → 2.000; bakiye 0; faturanın Kalan'ı 0 | A'yı 0 sayan: 4.000 alacaklı |
| 14 | 01.10 Alacak Yaz 1.000; işaretsiz 16.10 Ödeme 5.000; tek istekte tutar 6.000 + `expense: true` | A 1.000, K 5.000; bakiye 0 | eski tutarla ölçen: K 4.000, 1.000 borçlu |
| 15 | T1 boş, işaretsiz 16.10 Ödeme 5.000; T2'de 01.10 Alacak Yaz 3.000; tek istekte cari T2 + `expense: true` | T1 0; T2'de A 3.000, K 2.000, bakiye 0 | T1'de ölçen: T2 3.000 alacaklı |
| 16 | 1'in ödemesi Müşteri carisine taşınır | 409; iki carinin sayısı aynı | çift müşteriye geçer |
| 16b | Müşteri; 05.11 700'lük ÇEKLE ödeme; aday listesi | neden "Müşteri carisi" (`customer`) | sırayı ters kuran: "Çek / senetle…" |
| 17 | Kilit 31.10; toplu: Diğer 10.10 4.000; Diğer 05.11 2.500; Tedarikçi 05.11 çek 1.500; Müşteri 05.11 700 | yazılan 1 / 2.500; yazılamayan 3, üç ayrı neden | kilit aşan 6.500; çek yazan 4.000; müşteri yazan 3.200 |
| 18 | İki kalem seçili; biri arada silinir; gönderilir | 409 `expense-stale`; yazılan 0 | öbürünü yazan: 1 |
| 19 | Diğer; Borç Yaz 1.000 (01.09); Gider Ödemesi 9.000 (20.09); tür Müşteri; Şüpheliye Al 1.000 (10.09) | şüpheli kalan 1.000; bakiye 1.000 | süzgeç yok: kalan 0, "Tahsil Edildi" |
| 20 | Diğer; 01.09 Borç Yaz 2.000; 16.10 Gider Ödemesi 9.000; Alacak Yaşlandırma | 2.000, 65 günlük | ödeme satırı sayılırsa 20 günlük |
| 21 | 1 + Ekim tarihli Kira gider faturası 1.000 + KDV 200; Gider Raporu | Kira 10.000; KDV 200; Belge 1; Gider Ödemesi 1 | yok sayan 1.000; KDV'li 10.200; Belge 2 |
| 22 | Müşteride Alacak Yaz 1.750 indirim, 400 diğer | 611 = 1.750; 770.90 = 400; Gelir Tablosu Satış İndirimleri 1.750 | eski kod 770.90 = 2.150 |
| 23 | 22'nin 1.750'si sil + geri al; sonra yönü Borç'a, yeniden Alacak'a | dönünce 611 = 1.750; sonda 611 = 0, 770.90 = 2.150 | kolonu unutan: 611 = 0; sıfırlamayan: sonda 1.750 |
| 24 | 22'den sonra carinin türü Tedarikçi | 611 = 1.750 kalır | türe bakan: 0 |
| 24b | Müşteri A'da 300 indirim (İndirim / İskonto); kayıt Düzelt isteğiyle Müşteri B'ye taşınır (`reason` alanı yok) | 611 = 300 kalır | cari değişince silen: 611 = 0, 770.90 = 300 |
| 24c | 24b'nin kaydı bu kez Tedarikçi C'ye taşınır | 611 = 0; 770.90 = 300 | nedeni taşıyan: 611 = 300 |
| 25 | Müşteri satış 1.000, tamamı Değersiz; Borç Yaz 200; Alacak Yaz 500 | 409, "300 TL", satır yok, 200 borçlu; `writeOffOk` ile 300 alacaklı | eski kod: soru yok; kaydın tutarını yazan: "500 TL" |
| 26 | Değersiz'i olmayan caride Alacak Yaz 500 | sorusuz 500 alacaklı | her caride soran: 0 |
| 27 | Diğer; Borç Yaz 2.000 (01.10); işaretsiz Ödeme 9.000 (16.10); Ödeme Hatırlatma | hatırlatma 2.000, vade 01.10; karttaki Gecikmiş 11.000 | istisnasız: 11.000; kartı da değiştiren: 2.000 |
| 27b | 27'nin carisine toplu 'Cari Ekstresi' iletisi hazırlanır | "Vadesi geçen: 1 kalem, 2.000,00 TL"; "Güncel bakiye" 11.000 | yalnız alıcı alanını değiştiren: 2 kalem, 11.000 |
| 27c | Diğer; yalnız işaretsiz Ödeme 9.000 (16.10); aynı ileti | "Vadesi geçen" satırı YOK; "Güncel bakiye" 9.000 | eski kod: 1 kalem, 9.000 |
| 28 | Diğer; yalnız 9.000'lik çek ödemesi | "Gecikmiş Borç Yok"; kartta 9.000; etiket "Verilen Avans (Karşılığı Girilmedi)" | çeki ayırmayan: 9.000 hatırlatır |
| 29 | Kasa eksiye düşmeyi "Engelle"; kasada 100; Gider Ödemesi 9.000 | 409; caride 0 hareket | karşılık önce yazılıp kalırsa 9.000 alacaklı |
| 30 | 2.5.4 verisinde kilit 30.09 varken güncelleme | Mutabakat Testi uyarısız | iz sürümü yükselmezse "Donmuş Dönemin Kaynağı Değişti" |
| 31 | (SON ADIM; saat 05.01.2027) 1 + başka Diğer cariye 20.10 işaretsiz 5.000; Devir 31.12.2026; Devri Yenile | bilgi satırı 1 kalem 5.000; devir tamam; yeni yılda yalnız 5.000; yenilemeden sonra aynı | çift ayrı taşınırsa 14.000 borç + 9.000 alacak satırı |

## 6. TESTLER
Yeni: `test/gider-odemesi-255.test.mjs` (1–16, 19–21, 29), `test/gider-odemesi-toplu-255.test.mjs` (11, 12, 17, 18 + aynı istek iki kez), `test/alacak-nedeni-255.test.mjs` (22–26), `test/avans-hatirlatma-255.test.mjs` (27, 28 + `waFacts` = `detail`), `test/gider-kilit-izi-255.test.mjs` (30 + kapının tam denetime DÜŞMEDİĞİ), `test/devir-avans-bilgisi-255.test.mjs` (31).
Her test eski kodda kırmızı görülür, iletisi okunur. Sahte saat, lisans adresi `http://127.0.0.1:9`.
Beklentisi değişir: `c7b-goc52-kilit-izi-250` (:148) ve `c7b-kilit-izi-250` (:85) — "2.5.2" → "2.5.5" (3.8); tedarikçi / diğer carinin ödeme avansında "Tahsil Edilecek Borç" bekleyen testler → yeni etiket (S-PG-6; müşteri, stok, Borç Yaz bekleyenler DEĞİŞMEZ, tek tek bak); Gider Raporu sütun listesi (S-PG-2). Kâhin kayıtları ve sürücüleri ayrı ajanın (`go-kopru`).
Dar liste: yeni testler + cari-vade-245, cari-hareket-249, donmus-defter-250, banka-210-kapi-kapsam, banka-210-gg-kapi, supheli-degersiz-m2t5-251, whatsapp-onizleme-olcek-248, odeme-hatirlatma-254, mobil-yazma-247, sema-kapisi-bs7, yazim-duzeni, lisans-servisi-izolasyonu, platform-tasinabilirlik. Tam testi ana oturum koşar.

## 7. KOMŞULAR (`grep -rlE -- "<desen>" test | wc -l`, 2.5.4 ağacı)
`Tahsil Edilecek Borç` 49 · `Alacak Yaz` 92 · `Gider Raporu` 8 · `account_entries` 292 · `restoreEntry|account-entry` 28 · `batchSettleInput|accountSettleInput|obligation-input` 24 · `LOCK_SQL_VERSION` 7 · `doubtfulCredits` 2 · `overdueDebt` 84 · `vade-takip` 66 · `whatsapp/targets` 19 · `mobile-write|mobil/yazma` 6 · Alacak Yaşlandırma'nın dosyasını adıyla anan 0 (hücre 20 bu yüzden kalıcı test). Aynı yardımcıyı (`reconcileReceivables`) Nakit Akış da okur (routes/overview.mjs:451): karşılıklı ödeme orada da avans sayılmaz, hücre 1 ve 20'nin verisiyle bir kez de Nakit Akış'ta ölçülür.
Ana oturum için: bütün mutabakat ve güvenilirlik testleri, geri yükleme testleri.

## 8. KILAVUZ
Metin ve görüntü listesi `go-ekran`'dadır; bu ajan kılavuza yazmaz.

## 9. BİLİNEN SINIRLAR
- Aynı gün içinde sıra: açık borç ödeme gününün SONUNDAKİ görüntüyle ölçülür; o gün sonradan girilen Alacak Yaz A'yı değiştirmez.
- Geriye tarihli Gider Ödemesi eski borcu kapatır, sonraki işaretsiz ödeme avansa döner (hücre 3).
- Devirli dosyada devrin ödeme olarak taşıdığı satır etiketi ve hatırlatma istisnasını alır; içinde POS İadesi ya da stok iadesi varsa ayırt edilemez. Değersiz satırı arşiv yılında kalan caride S-MMI-7 sorusu çıkmaz.
- Hatırlatma ve ekstre iletisindeki genel bakiye değişmez. Silinenler'den dönen Alacak Yaz'da Değersiz sorusu yoktur. Stopaj, bordro ve KDV hesaplanmaz.

## 10. DOSYA ALANI
server/lib: expense-pairs.mjs (gövde), expense-payment.mjs (yeni), accounts.mjs, account-lines.mjs, general-ledger.mjs, integrity.mjs, integrity-scope.mjs, receivable-aging.mjs, bank/doubtful.mjs (yalnız :140), mobile-write.mjs, whatsapp/queue.mjs, db.mjs (yalnız :104 listesi); server/routes: accounts.mjs, ledger.mjs, report-center.mjs (yalnız Gider Raporu), overview.mjs, whatsapp.mjs, dues.mjs (gerekirse);
SON ADIM'da devir/plan-reader.mjs, devir/preflight.mjs; §6'daki testler. Aynı dosyalara sırayla girilir: report-center.mjs'te `tablo-m` senden önce; general-ledger, ledger, accounts, integrity, integrity-scope'ta `fatura-1`, receivable-aging'de `para-1` senden sonra. Başka dosya YOK (package.json, ci.yml, kılavuz, CHANGELOG ana oturumda; gereken satırı raporunda yaz).

## 11. HIZ
100 binlik kopyada önce / sonra (ana oturum ölçer): cari listesi, cari kartı, Vade Takip, takvim, Mizan, Alacak Yaşlandırma, Gider Raporu, Ödeme kaydı, 500 kalemlik toplu yazma. Asıl tuzak: karşılık satırı kapıyı TAM denetime düşürürse her kayıt ~1 sn uzar (3.8) — yazdığın gün test et.

## 12. SIRA (her adım ayrı commit)
1 kolon okumaları + expense-pairs + defter dalları + şüpheli süzgeci + kapı / kilit izi → 2 POST / PUT / DELETE / geri al → 3 cari kartı alanları, etiket, `avans` → 4 adaylar ve toplu yazma → 5 Neden ve Değersiz sorusu → 6 raporlar, yaşlandırma, hatırlatma, mobil → 7 (`para-1` girince) devir bilgi satırı.
