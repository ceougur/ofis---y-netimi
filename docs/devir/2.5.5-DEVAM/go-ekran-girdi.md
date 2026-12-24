# go-ekran — İŞ EMRİ (2.5.5; Gider Ödemesi, Alacak Yaz'ın nedeni, Değersiz Alacak'lı caride uyarı — EKRAN ve MOBİL)

Tek kaynağın bu dosya ve `go-sozlesme.md`'dir (alan, kod, hata cümlesi AYNEN oradan). Sunucuyu `go-sunucu` aynı anda yazar; `server/` klasörüne girme. Başlangıç: `t255-taban` (sunucuyu bekleme; sözleşme §10'daki sahte yanıtla dene). Satır numaraları 2.5.4 ağacından; kaymışsa işlev adıyla bul.

## 1. KARARLAR
Kullanıcı (02.12.2026, "önerilerini uygula"; 03.12.2026, "ÖNERİLERİNİ UYGULA"; 04.12.2026, "ÖNERİNİ UYGULA BEKLEYEN SORUN İÇİN"; 23.12.2026, "Hepsinde öneri"):
- **S-PG-1** Gider türü listesini sunucu verir. **S-PG-3 / S-PG-8** Açık borç varken program böler; düzeltmede açık borca giden kısım sabit kalır. Ekran bunu bilgi satırında söyler, hesabı sunucu yapar.
- **S-PG-4** Çek / Senet formunda kutu YOK; yerine cümle. **S-PG-5 / S-PG-6** Pencere açılıp sorulmaz, bilgi satırı vardır; etiket "Verilen Avans (Karşılığı Girilmedi)", zil grubu "Karşılığı Girilmedi", düğme "Karşılığını Yaz"; toplu yazmada yazılamayanlar nedeniyle listelenir.
- **S-PG-7** Mobil Ödeme formunda da kutu ve Gider Türü, carinin varsayılanıyla. "Bu caride hep işaretli gelsin" carinin varsayılanıdır; kutu işaretsiz kaydedilirse kapanır.
- **S-KS35-3** Müşteri carisinde kutu yok, karşılık yazılamaz. **S-DKKCSE-1** Çek / senetli ödemede düğme çalışmaz, nedenini söyler.
- **S-MMI-2** Müşterideki Alacak Yaz'da **Neden**: İndirim / İskonto, Diğer (varsayılan). **S-MMI-7** Değersiz Alacak'lı cariyi alacaklı yapan yeni Alacak Yaz'da uyarı + onay.
- **DOKUNMADAN KAYDET** (23.12.2026): düzenleme penceresi açılıp değişiklik yapılmadan kaydedilince veri tabanında hiçbir bilgi değişmez.
- **S-255-6** Ödeme Hatırlatma avansı saymaz: tamamı sunucuda, ekranda iş yok.
- **Günlük iş incelemesinden kalanlar** (kullanıcı 23.12.2026, AYNEN: "Önerini uygula, 2.5.5 e bırak, tasnif et ve sıralamasını ve yapacak ajanı, betiğini belirle"): eskiden beri var olan beş küçük ekran kusuru bu paketindir (3.11, 3.12); hiçbiri tutar, bakiye ya da kayıt kuralı değiştirmez.

Baş mimar (kullanıcıya gösterilir): Düzelt'te kutunun değeri KAYDIN kendisinden gelir, carinin varsayılanından değil; varsayılan yalnız kullanıcı kutusuna dokunursa gönderilir · Düzelt'te gösterilen sayı ödemenin bugünkü avansıdır, ödeme gününün açık borcu değil · çekle verilen avans da aynı etiketi ve grubu alır ·
toplu pencerede kutular işaretsiz gelir (yanlışlıkla topluca gider yazılmasın), "Tümünü Seç" bir onay kutusudur · cümlelerdeki tutar "3.000,00 TL" biçiminde AYNEN yazılır, liste ve toplamlardaki tutar ekranın para yazımıyla (₺).

## 2. BUGÜN NASIL (HA = client/assets/hof-accounts.js)
- Hareket formu `editEntry` HA:1254: yol seçici, "Kredi Kartına İade" kutusu (`refundBox`; görünürlük `syncCardRefund`), Kapatılacak Fatura (`invoiceId`, boş = "Otomatik (Vadesi En Önce Gelen)"), bilgi notu `hof-acc-fifo-note`, gönderim `HOF.bank.withConfirms(send)` + form açılışındaki `requestId`. Formda cari değiştirme alanı yok.
- Form açıklamaları `ENTRY_HELP` HA:59–62: Borç "(ör. verilen hizmet, satış, aidat)", Alacak "(ör. alınan mal, hizmet faturası)". Kart satırları `lineActions` ~HA:552, `ledgerRow` ~HA:577. Dışa açılan işlevler `HOF.accounts` HA:2139.
- Takvim / zil / Vade Takip düğmeleri tek yerden: hof-promises.js `DUE_SOURCES.account` ~:191, `actionsOf` :203. Zil grupları hof-alerts.js:580. Vade Takip `vadeView` hof-overview.js:522, yön seçicisi :529. Çek formu hof-cheques.js:254.
- Mobil: client/mobil/yazma.js düğmeler :62–72, `bilgiNotu` :100, `openForm` :113.

## 3. YAPILACAK
**3.1 Ödeme formu — kutu.** Ödeme Yolu'nun (ve hesap seçicisinin) altında onay kutusu **Gider Ödemesi (Karşılığını da Yaz)**. İşaretliyken altında **Gider Türü** (liste `account.expenseTypes`) ve **Bu caride hep işaretli gelsin** kutusu.
Görünür: tür Ödeme + `expenseTypes` dolu (Tedarikçi / Diğer) + yol Nakit / Havale-EFT / Kredi Kartı + Kapatılacak Fatura boş. Yol ya da fatura değişince yeniden bakılır. POS İadesi satırının düzeltmesinde kutu yok. Türü sonradan Müşteri olmuş caride işaretli kaydın düzeltmesinde kutu da liste de görünmez, hiçbir gider alanı gönderilmez.
Başlangıç: YENİ → kutu `expenseDefault !== ""`, tür `expenseDefault || "other"`, "hep" kutusu `expenseDefault !== ""`. DÜZELT → kutu ve tür kayıttan (`entry.expense`); işaretsiz kayıtta kutu işaretsiz, tür `expenseDefault || "other"`; "hep" kutusu `expenseDefault !== ""`.
Gönderim sözleşme §3'teki tablodur: Düzelt'te `expenseDefault` yalnız kullanıcı o kutuya dokunduysa. Mevcut `body = { ...data, … }` satırı bu alanları kendiliğinden taşımasın; gizli kutunun değeri gönderilmez.

**3.2 Bilgi satırları** (kutunun altında, tek satır yer; pencere / soru yok):
| Durum | Metin |
|---|---|
| YENİ, işaretli, açık borç 0 < O < tutar | Bu caride açık borcunuz 3.000,00 TL; ödemenin 9.000,00 TL'si gider karşılığı yazılır. |
| YENİ, işaretli, O ≥ tutar | Bu caride açık borcunuz 12.000,00 TL; ödemenin tamamı bu borcu kapatır, gider karşılığı yazılmaz. |
| YENİ, işaretsiz, O = 0 | Bu ödeme açık bir borcu kapatmıyor. Gider ise kutuyu işaretleyin; işaretlemezseniz cari size borçlu (verilen avans) yazılır. |
| DÜZELT, işaretsiz kayıt, kutu işaretlendi, tutar ve tarih aynı | Ödemenin 1.000,00 TL'si gider karşılığı yazılır. (`avansLeft`; yoksa: Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz.) |
| DÜZELT, işaretsiz kayıt, kutu işaretlendi, tutar ya da tarih değişti | Açık borcunuzu aşan kısım gider karşılığı yazılır. |
| DÜZELT, işaretli kayıt | Ödemenin 3.000,00 TL'si açık borcu kapattı; kalan 7.000,00 TL gider karşılığıdır. (`expense.open` sabit, kalan = max(0, formdaki tutar − open); open 0 ise satır yok) |
| İşaretli ve tür Kira ya da Maaş ve Personel | ek satır: Net ödemeyi kaydeder; stopaj ve bordro için mali müşavirinize danışın. |
| İşaretli | ek satır: KDV'li faturanız varsa Fatura → Hizmet ve Gider Alışı ile girin; bu kutu KDV indirmez. |
| YENİ, işaretli, O = 0 | satır yok |
| YENİ, işaretsiz, O > 0 | satır yok (O < tutar olsa da) |
| Müşteri carisinde Ödeme | Müşteriye ödeme iade ya da avans olarak yazılır. |
O = `open-payable` isteğinin yanıtı: yalnız YENİ ödemede ve kutu görünürken; form açılınca bir kez, sonra TARİH değişince (tutar yazarken istek yok; geç gelen eski yanıt yenisini ezmez). İstek hata verirse satır boş kalır, kayıt engellenmez. Kutu işaretliyken bugünkü `hof-acc-fifo-note` gizlenir (iki cümle çelişmesin).
Kayıttan sonra bildirim: `expenseWritten.amount` > 0 ise "Ödeme kaydedildi; 9.000,00 TL gider karşılığı yazıldı.", 0 ise "Ödeme kaydedildi; açık borcu kapattı, gider karşılığı yazılmadı." (Düzelt'te "Hareket düzeltildi; …"). Makbuz düğmesi kalır.

**3.3 Kart satırları.** Karşılık satırı (`source "expense"`): adı sunucudan ("Gider Karşılığı · Kira"), Düzelt / Sil yok, tek düğme **Ödemeyi Aç** (aynı karttaki `sourceId` ödemesini Düzelt penceresinde açar). `avansLeft` olan ödemede, yetkisi olana **Karşılığını Yaz**.
İşaretli ödeme silinirken onay metnine eklenir: "Gider karşılığı da birlikte silinir."

**3.4 Karşılığını Yaz penceresi** — HA'da `HOF.accounts.writeExpense({ entryId = "", onDone })`; tek ve toplu aynı pencere. Açılınca `expense-candidates` okunur (tekse `entryId` ile). Toplu pencere Vade Takip listesindeki arama ve süzgeçten BAĞIMSIZDIR: karşılığı girilmemiş bütün ödemeleri getirir (listede seçim kutusu yoktur, seçim penceredendir).
- Yazılabilenler: kutu, cari adı (Cari No), tarih, kalan, **Gider Türü** seçici (`types`; başlangıç `expenseCode`). Tekse kutu işaretli, topluda işaretsiz + **Tümünü Seç**. Altta seçilenlerin **Toplam**'ı.
- **Yazılamayanlar** bölümü: cari, tarih, kalan ve `reason` cümlesi. Tek kalem yazılamıyorsa pencere yalnız nedeni gösterir, kaydet düğmesi yok.
- Düğme **Karşılığını Yaz**: `expense-offsets`, pencere açılışındaki tek istek kimliği, en çok 500 kalem (fazlası seçilirse "Bir kerede en çok 500 ödeme yazılır." denir). Hata cümlesi pencerede kalır; `expense-stale`'de liste yenilenir, seçim ve istek kimliği sıfırlanır.
- Sonuç bildirimi: "3 ödemenin karşılığı yazıldı; toplam 15.000,00 TL." ve `skipped` varsa " 2 ödeme yazılamadı." Sonra cari kartı, takvim, zil ve Vade Takip yenilenir (bugünkü para kaydı olayları).

**3.5 Zil ve takvim.** hof-promises.js `DUE_SOURCES.account.pay`: `item.avans` ise "Tahsilat Gir" yerine **Karşılığını Yaz** (yalnız `accounts.manage`; `writeExpense({ entryId: item.entryId })`), Cariyi Aç kalır. hof-alerts.js: "Tahsilat alınmadı"dan `due.avans` olanlar çıkar, hemen altına **Karşılığı Girilmedi** grubu; "Yaklaşan tahsilatlar" değişmez. Rozet sayısı değişmez.

**3.6 Vade Takip.** Yön seçicisine **Verilen Avanslar** (`direction=avans`; ekran, PDF, Excel aynı parametre; seçim geri gelince korunur). `accounts.manage` yetkisi olana, listede en az bir `avans` satırı varken **Seçilenlerin Karşılığını Yaz** düğmesi → toplu pencere; kayıttan sonra liste yenilenir.

**3.7 Çek / Senet formu.** Yeni evrak, yön "Ver": açıklamanın sonuna "Çekle gider ödemesinde önce Alacak Yaz ile borcu girin, sonra çeki verin." Ayrıca bağsız seçeneğin adı (hof-cheques.js:337, bugün "Otomatik (En Eski Açık Fatura)") cari formundakiyle aynı olur: "Otomatik (Vadesi En Önce Gelen)"; aynı kutunun yardım cümlesinde "fazlası en eski açık faturaya gider" → "fazlası vadesi en önce gelen açık borca gider" (kalanı AYNEN) — davranış zaten budur, yalnız yazı yanlıştı.

**3.8 Alacak Yaz ve Borç Yaz.** Müşteri carisinde yön Alacak iken **Neden** seçici: "Diğer" (varsayılan, değer ""), "İndirim / İskonto" (`discount`). Düzelt'te `entry.glReason`'dan gelir; yön Borç'a çevrilince gizlenir. Açılış satırında ve Müşteri dışında görünmez ve gönderilmez.
Açıklamalar: Borç "Cari size borçlanır. Kasa'ya yazılmaz." · Alacak "Siz cariye borçlanırsınız. Kasa'ya yazılmaz." İkisinin sonuna: "Faturalı alım ve satışı Fatura'dan girin; Alacak Yaz / Borç Yaz faturasız düzeltme içindir (KDV ayrılmaz)."
`credit-over-write-off` (409): HA'daki `send` sarılır (hof-bank.js'e GİRME): sunucunun cümlesi sorulur, başlık "Değersiz Alacak Var", **Yine de Kaydet** / **Vazgeç**. Onayda AYNI `requestId` ile `writeOffOk: true`; Vazgeç'te form açık kalır, "Kaydedilmedi." denir.

**3.9 Mobil** (client/mobil/yazma.js). "Ödeme Gir" hedefine `type`, `expenseDefault`, `expenseTypes` geçirilir. Tür Tedarikçi / Diğer ise Ödeme Yolu'nun altında aynı kutu ve işaretliyken Gider Türü; varsayılan GÖRÜNÜR gelir. "Hep işaretli" kutusu yok. Gövde: `expense` ve işaretliyse `expenseCode`; `expenseDefault` gönderilmez.
Kutu işaretliyken not: "Açık borcunuz varsa önce o kapanır, kalanı gider yazılır." + bugünkü tarih cümlesi. Bekleyen (belirsiz) gönderimde alanlar kayıtla birlikte saklanır.

**3.10 Görünüm.** Kutu "Kredi Kartına İade" kutusuyla, Gider Türü ve Neden "Ödeme Yolu" seçicisiyle aynı yazı ailesi, punto, yükseklik ve çerçevede (e2e'de hesaplanmış stille). Görünen adlar her sözcüğü büyük, cümleler cümle düzeninde; "Bu caride hep işaretli gelsin" kullanıcının onayladığı metindir, cümle düzeninde kalır ve test/yazim-duzeni.test.mjs'in onay kutusu istisna listesine eklenir.

**3.11 Tahsilat / Ödeme formundan evrak penceresine tarih ve açıklama.** Bugün Tahsilat Yolu › Çek / Senet seçilip kaydedilince açılan evrak penceresine yalnız cari, tutar ve fatura geçiyor; formda yazılan tarih ve açıklama düşüyor (Alış Tarihi bugün, Açıklama boş). `HOF.cheques.newFor` (hof-cheques.js:746) iki yeni alan alır: `date` ("YYYY-AA-GG") ve `note`; ikisi `preset`'e girer. `chequeForm`: `issueDate` başlangıcı `cheque?.issueDate || preset?.date || todayIso()`, `note` başlangıcı `cheque?.note || preset?.note || ""`. HA:1356'daki çağrı `date: data.date, note: data.note` verir. Fatura kartındaki aynı çağrıyı `gunluk` paketi yazar; ALAN ADLARI bunlardır, değiştirme. Vade Tarihi önceden dolmaz (evrakın kendi vadesidir); verilmeyen alanda bugünkü davranış.

**3.12 Dört küçük yazı.**
- Anlık Durum, Toplam Borç kutusu (hof-overview.js:163): "₺1.720 çek 7 gün içinde" → "₺1.720 çek vadesi geçmiş ya da 7 gün içinde" (sayı zaten geciken + bugün + 7 gündür; sayı AYNEN).
- Nakit Akış satırının kaynak adı (`ROW_LABELS`, hof-overview.js:302): eksik üç ad eklenir, sunucudaki `SOURCE_TEXT` (server/routes/overview.mjs:43) ile AYNEN: `pos` "POS", `posBlocked` "Blokeli POS", `posFee` "Komisyon Tahsili". Süzgeç kutuları (`SOURCE_LABELS`) DEĞİŞMEZ. Bankaya tahsile verilmiş çek ve senet ekranda "Çek" / "Senet" olarak KALIR (satırın kaynağı `cheque` / `note`; 2.2.0 kararı, server/routes/cheques.mjs:1012: 'ekrandaki kaynak etiketi bugünkü gibi çalışır'; satırın metninde zaten "Bankada Tahsilde · <banka>" yazar; PDF ve Excel "Tahsildeki Çek ve Senet" yazar): `row.flow` ekranda KULLANILMAZ.
- Cari kartında ve taksit kartında "· Kayda git" (HA:582, hof-plans.js:518) bağlantının DIŞINDA duran bir yazı, tıklanmıyor: aynı `<a data-act="reveal">` içine alınır, "Kayda Git" yazılır. Başka sayfadaki ve tabloda bulunamayan kaydın yazıları AYNEN.
- Devredilmiş caride Faturalar bölümü (HA:644) boşken: carinin hareketlerinde (`account.ledger`) kimliği `devir-<yıl>-kalem-inv:` ile başlayan satır varsa cümlenin başı "Bu yıl faturası yok. Geçen yıldan devreden faturası Hareketler'deki devir satırında." olur; öbür carilerde "Bu carinin faturası yok." AYNEN. "Üstteki … ile kesin." ucu iki hâlde de kalır.

## 4. DOKUNULMAZ
Tahsilat formu · Kredi Kartına İade davranışı · Kapatılacak Fatura listesi · hof-bank.js · takvim / zil sayıları ve tutarları · Müşteri carisinin "Tahsilat Gir" düğmesi · cari kartındaki Gecikmiş Borç · WhatsApp ekranları · mobil Tahsilat ve Stok formları.

## 5. KABUL HÜCRELERİ (bugün 05.11.2026; ekrandan; "borçlu" = cari bize borçlu)
| # | Adım | Beklenen | Yanlış kod → sayı |
|---|---|---|---|
| 1 | Diğer Ahmet Yılmaz (0500 111 22 33); 16.10 nakit Ödeme 9.000, kutu, Kira | bakiye 0; satırlar Gider Karşılığı · Kira 9.000 ve Ödeme 9.000; zilde kalem yok | alan gitmezse 9.000 borçlu |
| 2 | Tedarikçi; 01.10 Alacak Yaz 3.000; Ödeme 12.000, tarih 16.10, kutu, Kira | satır "açık borcunuz 3.000,00 TL … 9.000,00 TL'si"; bakiye 0 | bölmeyi söylemeyen satır: 12.000,00 TL'si |
| 3 | KENDİ carisinde (Tedarikçi, 2'ninki değil): Alacak Yaz 3.000, 20.10 tarihli; Ödeme 12.000; Ödeme tarihi 16.10 seçilir, sonra 25.10 | 16.10'da açık borç satırı yok; 25.10'da 3.000 / 9.000 | tarihe bakmayan: ikisinde de 3.000 |
| 4 | 16.10 işaretsiz Ödeme 5.000; 25.10 Alacak Yaz 4.000; Düzelt → kutu | satır "1.000,00 TL'si"; kayıttan sonra karşılık 1.000, bakiye 0 | ödeme gününü soran: ekran 5.000 der |
| 5 | 1'de "hep" kutusuyla kaydet; aynı cariye yeni Ödeme aç; kutuyu kaldırıp 100 kaydet; yeniden aç | ilkinde işaretli + Kira; ikincisinde işaretsiz | `expenseDefault: false` gönderilmezse yine işaretli |
| 6 | Varsayılanı Yakıt ve Ulaşım olan caride Kira'lı ödemeyi Düzelt'te aç, dokunmadan Kaydet | hiçbir satır ve varsayılan değişmez; tür Kira | varsayılandan dolduran: tür Yakıt; her zaman gönderen: varsayılan Kira |
| 7 | Varsayılanı işaretli caride eski İŞARETSİZ ödemeyi aç, dokunmadan Kaydet | karşılık yazılmaz; varsayılan kalır | varsayılandan işaretleyen: bakiye 9.000 → 0 |
| 8 | Kutu işaretliyken Kapatılacak Fatura seçilir, sonra Çek / Senet seçilir | kutu gizli; istekte `expense`, `expenseDefault` yok | gizli değeri gönderen: 409 |
| 9 | İşaretli ödemeyi Düzelt, fatura seç, Kaydet | istekte `expense: false`; karşılık silinir | göndermeyen: 409 |
| 10 | Karşılık satırı | Düzelt / Sil yok; Ödemeyi Aç ödemenin penceresini açar | — |
| 11 | Kilit 31.10; Diğer 10.10 4.000, Diğer 05.11 2.500, Tedarikçi 05.11 çek 1.500, Müşteri 05.11 700; Vade Takip › Seçilenlerin Karşılığını Yaz › Tümünü Seç | yazılabilen 1, Toplam 2.500; Yazılamayanlar 3 ayrı cümle; kayıttan sonra 1 / 2.500 | nedenlileri toplama katan: 8.700 |
| 12 | Aynı veride Verilen Avanslar süzgeci; PDF ve Excel | yazmadan önce 3 kalem, 8.000 (Müşteri'nin 700'ü yok); üçü de aynı | süzmeyen: 4 kalem, 8.700 |
| 13 | Zil: aynı veri | "Karşılığı Girilmedi" 3; "Tahsilat alınmadı" 1 (Müşteri) | ayırmayan: 4 |
| 14 | Çekli avans kaleminde Karşılığını Yaz | "Çek / senetle yapılan ödemenin karşılığı buradan yazılmaz; Alacak Yaz ile borcu girin."; kaydet düğmesi yok | — |
| 15 | Müşteride Alacak Yaz 1.750, İndirim / İskonto; Düzelt'te dokunmadan Kaydet | Neden "İndirim / İskonto" gelir; 611 = 1.750 kalır | boş gönderen: 611 = 0 |
| 16 | Tedarikçide Alacak Yaz 640 | Neden yok; kayıt geçer | `reason` dolu gönderen: 400 |
| 17 | Müşteri satış 1.000, tamamı Değersiz; Borç Yaz 200; Alacak Yaz 500 → Vazgeç; yeniden → Yine de Kaydet | soruda "300 TL"; Vazgeç'te 200 borçlu ve satır yok; onayda 300 alacaklı | yeni istek kimliğiyle çift tıklama: 800 alacaklı |
| 18 | KENDİ carisinde (Diğer; 16.10 nakit Ödeme 9.000, kutu, Kira, "hep" işaretli kaydedilmiş) telefondan Ödeme 1.250 | kutu işaretli, Kira; bakiye 0; bu carinin 770'i 10.250 | alan düşerse 1.250 borçlu |
| 19 | Müşteri carisinde Ödeme (masaüstü ve telefon) | kutu yok; masaüstünde "Müşteriye ödeme iade ya da avans olarak yazılır." | — |
| 20 | Tahsilat 640,00, tarih 02.11.2026, açıklama "kapora", yol Çek / Senet, Kaydet · aynısı Ödeme'de (tarih 03.11.2026) | evrak penceresinde Alış Tarihi 02.11.2026 (Ödeme'de Veriliş Tarihi 03.11.2026), Açıklama "kapora", tutar 640,00, Vade boş; vade 10.01.2027 yazılıp kaydedilince cari satırının tarihi 02.11.2026 | bugün 05.11.2026 ve boş açıklama |
| 21 | DEĞİŞMEZ: Çek / Senet sayfasından Çek / Senet Al · kayıtlı çek Düzenle | Alış Tarihi bugün, Açıklama boş · çekin kendi tarihi ve açıklaması | varsayılanı öne alan kod kayıtlı çeki değiştirir |
| 22 | Tedarikçiye verilen çek 1.720,00, vadesi 8 gün geçmiş; Anlık Durum | "₺1.720 çek vadesi geçmiş ya da 7 gün içinde" | bugün "7 gün içinde" |
| 23 | Nakit Akış: ileri tarihli POS geçişi, komisyonu ayrı çekilen POS, tahsile verilmiş çek | satırlarda "POS", "Komisyon Tahsili"; tahsile verilmiş çekin satırında "Çek" (bugünkü gibi); PDF DEĞİŞMEZ ("POS", "Komisyon Tahsili", "Tahsildeki Çek ve Senet") | bugün "pos", "posFee" |
| 24 | Kayda bağlı caride ve taksit kartında "Kayda Git" yazısına tıklanır | pencere kapanır, kayıt tabloda açılır | bugün hiçbir şey olmaz |
| 25 | Devredilmiş dosyada geçen yıldan açık faturası devreden cari · hiç faturası olmayan cari | "Bu yıl faturası yok. Geçen yıldan devreden faturası …" · "Bu carinin faturası yok." | — |

## 6. TESTLER
Yeni e2e: `test/e2e/senaryo-gider-odemesi-255.mjs` (1–14, 18, 19; insan hızında tıklama + Tab, kayıttan sonra veri tabanı okunur; pencere seçicisi en üstteki pencereye bağlanır, beklenen soru `if (varsa)` ile atlanmaz) ve `test/e2e/senaryo-alacak-nedeni-255.mjs` (15–17, 20–25). Birim: `test/gider-formu-255.test.mjs` (gönderim tablosu; sahte sunucu sözleşme §10'daki retleri verir).
**DOKUNMADAN KAYDET listesi** test/fixtures/duzenleme-para.mjs'e (aynı PUT çağrısının ek satırları, `cagri: 0`): `{ dosya: "hof-accounts.js", pencere: "Ödemeyi Düzelt › Gider Ödemesi (Karşılığını da Yaz)", adim: "gider-odemesi", cagri: 0 }` ve
`{ dosya: "hof-accounts.js", pencere: "Alacak Kaydını Düzelt › Neden", adim: "alacak-nedeni", cagri: 0 }`. İki adım `test/e2e/senaryo-dokunmadan-para.mjs`'te hücre 6, 7 ve 15 ile yazılır (dosyada yalnız bu iki yeni adım eklenir; :740 ve :748 `gunluk`undur, dokunulmaz); dosya başlangıç ağacında yoksa `senaryo-dokunmadan-genel.mjs` kalıbıyla açılır ve ana oturuma yazılır.
Beklentisi değişir: zilde / takvimde tedarikçi ya da diğer carinin ödeme avansını "Tahsilat alınmadı", "Tahsil Edilecek Borç" ya da "Tahsilat Gir" ile bekleyen e2e'ler → yeni grup / etiket / düğme (S-PG-6); müşteri kalemleri DEĞİŞMEZ.
Dar liste: duzenleme-pencereleri, yazim-duzeni, lisans-servisi-izolasyonu, platform-tasinabilirlik, ci-kapi-listesi (yeni e2e'lerin ci.yml satırı ana oturumda), kanit-araci; e2e senaryo-cari-vade-245, senaryo-pil-karti-245, senaryo-tyk-tur2a-250, senaryo-211, senaryo-mobil-yazma-247. Uçtan uca koşu `go-sunucu` birleşince; o güne dek e2e "denenmedi" yazılır.

## 7. KOMŞULAR (`grep -rlE -- "<desen>" test | wc -l`, 2.5.4 ağacı)
3.11 / 3.12 için: `git grep -nE "Kayda git|7 gün içinde|faturası yok|cheques\.newFor|ROW_LABELS" -- test` (bugün bekleyen ekran testi yok; bulursan rapora yaz).
`hof-accounts` 38 · `hof-alerts` 9 · `hof-overview` 7 · `chequeForm|hof-cheques` 15 · `Tahsil Edilecek Borç` 49 · `Tahsilat alınmadı` 3 · `Kapatılacak Fatura` 97 · `Alacak Yaz` 92 · `mobile-write|mobil/yazma` 6. Bugünkü yardım metnini ("alınan mal, hizmet faturası") bekleyen test 0.

## 8. KILAVUZA GİRECEK CÜMLE (ana oturum işler; `docs/kilavuz/…Kilavuzu.html:242`'deki eski gider maddesinin yerine)
1. **Faturasız gider ödemesi (kira, maaş):** cari kartında − Ödeme'yi açın, **Gider Ödemesi (Karşılığını da Yaz)** kutusunu işaretleyip Gider Türü'nü seçin; program gideri ve ödemeyi birlikte yazar, cari bakiyesi sıfır kalır. "Bu caride hep işaretli gelsin" derseniz sonraki ödemede kutu hazır gelir.
2. **Sonradan fark ederseniz:** Vade Takip'te **Verilen Avanslar**'ı seçip **Seçilenlerin Karşılığını Yaz**'a basın. Çekle ödediyseniz borcu Alacak Yaz ile girin.
3. **Müşteriye indirim:** faturasız indirimde Alacak Yaz'ı açıp Neden'e İndirim / İskonto seçin. KDV'li faturanız varsa Fatura'dan girin; bu kayıtlar KDV'yi değiştirmez.
Görüntüsü değişen ekranlar: Ödeme formu (kutu, bilgi satırı), Alacak Yaz formu, cari kartı hareketleri, zil penceresi, Vade Takip, Karşılığını Yaz penceresi (yeni), Çek / Senet Ver, mobil Ödeme.

## 9. BİLİNEN SINIRLAR
- Bilgi satırındaki açık borç form açılınca ve tarih değişince okunur; o arada başka kullanıcının kaydı satırı eskitebilir, yazılan sayı sunucununkidir (bildirimde görünür).
- Faturaya bağlı ödemenin fazlası için kutu ve karşılık yoktur; neden cümlesi Otomatik'e yönlendirir. Mobilde varsayılan değiştirilemez, toplu yazma yoktur.
- Sıkışırsa düşebilecekler (yalnız ana oturum kararıyla, sırayla): "Bu caride hep işaretli gelsin", "Verilen Avanslar" süzgeci.

## 10. DOSYA ALANI
client/assets: hof-accounts.js, hof-promises.js, hof-alerts.js, hof-overview.js, hof-cheques.js, hof-plans.js (YALNIZ :518'deki bağlantı; dosyanın kalanı başka paketin), hof-ui.css (yalnız kendi bölümün); client/mobil/yazma.js ve gerekiyorsa mobil stil dosyası; §6'daki testler, test/fixtures/duzenleme-para.mjs, test/yazim-duzeni.test.mjs (yalnız istisna satırı). Başka dosya YOK (server/, hof-bank.js, package.json, ci.yml, kılavuz, CHANGELOG). hof-accounts.js'te değişikliğini `editEntry` + kendi işlevinde topla: `fatura-2` aynı dosyaya senden sonra girer.

## 11. HIZ
Kart açılışında ek istek yok. Ödeme formu açılışında bir küçük istek (`open-payable`), formun açılmasını bekletmez. 500 kalemlik toplu pencere tek seferde çizilir, tür değişince yalnız o satır güncellenir.

## 12. SIRA (her adım ayrı commit)
1 Ödeme formu kutusu, gönderim tablosu, bilgi satırları → 2 kart satırları + Karşılığını Yaz penceresi → 3 zil, takvim, Vade Takip → 4 Alacak Yaz Neden, yardım metinleri, Değersiz sorusu, çek cümlesi → 5 mobil → 6 evrak penceresine tarih ve açıklama, dört küçük yazı (3.11, 3.12) → 7 DOKUNMADAN KAYDET satırları ve e2e.
