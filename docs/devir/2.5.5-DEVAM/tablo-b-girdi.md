# `tablo-b` — İŞ EMRİ: BÜYÜK DEFTER + YEVMİYE'DE HESAP SÜZGECİ (2.5.5)
Satır numaraları 4dc6c5185 ağacındandır; kayarsa işlev adına bakılır. Kısaltmalar: AL = server/lib/account-ledger.mjs · RD = server/routes/reports-defter.mjs · RC = server/routes/report-center.mjs · GL = server/lib/general-ledger.mjs · SNAP = server/lib/ledger-snapshots.mjs.
BAŞLAMA KOŞULU: `tablo-m`nin iskelet commit'i. O commit AL ve RD'yi boş gövdelerle, rapor kaydını, iş parçacığı türünü, hesap seçicisini ve satır düğmesini bağlar; bu paket YALNIZ gövdeleri yazar.

## 1. KARARLAR
- Kullanıcı 23.12.2026: "2.5.5 sürümünde bilanço işleri de vardı. Kontrol et o işlerde dahil" (Büyük Defter ve Yevmiye'de hesap süzgeci bu işin parçasıdır).
- Çekirdek planı §7: "hesap (ve alt hesap / cari) seçimi, dönem; dönem başı devir + tarih sıralı hareketler + kümülatif bakiye + toplamlar; satırdan kaynağa 'Kayda Git'. Yevmiye Defteri'ne hesap süzgeci." Yetki Ana Defter raporlarıyla aynı (Finans Raporları; Muhasebe görür).
- Kalıcı ürün kararları: ekran = PDF = Excel; altta TOPLAM; ilk açılış "Bu Yıl", son dönem hatırlanır; boş dönemde ipucu. Aynı tarihli kayıtlar kimlikle sıralanmaz: olay sınıfı → yazım sırası.
- BAŞ MİMAR KARARLARI (teslim notunda gösterilir): Büyük Defter'in Devreden'i Hesap Planı Mizanı'nın "Devir"iyle AYNI tanımdır (gelir / gider hesabında da; 2. bölüm) · Yevmiye'de hesap seçilince o hesabın geçtiği MADDELER bütün satırlarıyla görünür; tek hesabın satırları Büyük Defter'in işidir.

## 2. BUGÜN NASIL
- Hesap Planı Mizanı (RC:792) yalnız ana hesabı toplar: Devir = dönemden önceki BÜTÜN borç − alacak (`trialBalance` GL:1006; donmuş dönemde `trial` SNAP:435). Devredilmemiş dosyada 600 hesabının Devir'i önceki yılın satışını içerir; Büyük Defter de öyle gösterir.
- Yevmiye Defteri (RC:812) `ledger().book({ from, to })` maddelerini `book`'un verdiği SIRAYLA yazar. Sıra hazırdır: açık dönemde tarih → olay sınıfı → yazım sırası (`journalSort` GL:951), donmuş dönemde `ORDER BY date, run, run_seq` (SNAP:361).
- `book({ from })` from'dan önceki maddeleri GARANTİ ETMEZ (SNAP:380-393): bitmemiş eski kurallı dondurma koşusu varken from o koşunun gününden sonraysa ara dilim düşer (`afterCoverage` SNAP:395). Donmuş satırlar `ledger_snapshots` tablosundadır: `entry_id, date, run, run_seq, account, sub, party, debit_minor, credit_minor, source, text`.
  Tabloda kapsamdan SONRAKİ bayat satırlar bulunabilir: her sorguda `date <= kapsam` şarttır. Kapsam: `ledger.snapshots.state().coverage` ("" = kilitli dönem yok).
- Satırın `party`'si cari kimliğidir; 120, 127, 128, 320, 336 hesaplarında dolar (`PARTY_ACCOUNTS` GL:289). Carisiz taksit kartının 127 satırında `plan:<kart kimliği>` yazar.

## 3. YAPILACAK
### 3.1 `accountLedgerOf` (AL) — sözleşme iskeletteki gibi: `{ store, ledger, hesap, cari = "", from = "", to = "" }` → `{ hesap, cari, from, to, devredenMinor, satirlar, donem: { borcMinor, alacakMinor }, sonMinor }`
İş parçacığında ve yerinde aynı kodla çalışır; hiçbir şey yazmaz; bütün tutarlar kuruş tamsayıdır.
1. EŞLEŞME: `hesap` ana hesapsa ("102") satırın `account`'u, alt hesapsa ("102.01"; noktalı kod) satırın `sub`'ı eşit olmalı. Ana hesap bütün alt hesaplarını kapsar. `cari` doluysa ayrıca `party === cari` ya da `party === "plan:" + kart` (kart = `plans.account_id = cari` olan kartlar; tek sorgu). Ad ile eşleme YOK.
2. DEVREDEN — ÜÇ KİLİT DURUMUNDA DA AYNI SAYI ÇIKAR. `kapsam` = `ledger.snapshots.state().coverage`:
   (a) kapsam yok: `book({ to })` içinden tarihi `from`'dan küçük eşleşen satırların borç − alacağı;
   (b) kapsam var ve `from` ≤ kapsam: TEK toplu SQL (`SUM(debit_minor - credit_minor)`, `date < from`, hesap [alt hesap, cari]); dönemin maddeleri `book({ from, to })`'dan;
   (c) kapsam var ve `from` > kapsam: toplu SQL (`date <= kapsam`) + `book({ from: kapsam + 1 gün, to })` içinden tarihi `from`'dan küçük eşleşen satırlar. Yalnız donmuş toplamı almak ya da `book({ from })` çağırmak YANLIŞTIR.
   Üç durumda da `book`'a verilen başlangıç: kapsam yoksa "", `from` ≤ kapsamsa `from`, değilse kapsam + 1 gün. `from` boşsa devreden 0 ve bütün maddeler dönemdedir. Donmuş geçmiş madde madde okunmaz.
3. DÖNEM: tarihi [from, to] içinde olan maddelerin eşleşen HER satırı bir satırdır (bir maddede aynı hesap iki kez geçiyorsa iki satır). SIRA `book`'un verdiği sıradır; AL yeniden SIRALAMAZ.
4. `bakiyeMinor` = devreden + o satıra kadarki borç − alacak. `donem` ve `sonMinor` BÜTÜN satırlardan; sonMinor = devreden + dönem borcu − dönem alacağı.
5. Satır: `{ id: madde kimliği, tarih, islem: madde.source, aciklama: madde.text || "", account, sub: sub || "", party: party || "", borcMinor, alacakMinor, bakiyeMinor }`.

### 3.2 Büyük Defter raporu (RD `defterReports(ctx)`)
Tanım: `id: "buyuk-defter"` · grup "Ana Defter" · başlık "Büyük Defter" · açıklama "Bir hesabın devreden bakiyesi, dönem hareketleri ve her satırdan sonraki bakiyesi." · `params: ["range", "glAccount", "account"]` · `preset: "thisYear"` · `agir: true`.
1. Aralık `ctx.rangeOf(query, "thisYear")`. Hesap `query.glAccount`, boşsa "100". Kod ana hesapsa planda (`CHART`), alt hesapsa ana hesabı planda olmalı; değilse 400 `hesap-yok`: "Hesap bulunamadı; listeden bir hesap seçin." Bugün hareketi olmayan alt hesap hata değildir.
2. Cari (`query.account`) yalnız 120, 127, 128, 320, 336'da: başka hesapta 400 `buyuk-defter-cari`: "Cari süzgeci yalnız cari hesaplarında (120, 127, 128, 320, 336) kullanılır." Olmayan cari 404 "Cari bulunamadı."
3. Veri: `await ctx.financialStatements().compute({ kind: "account-ledger", hesap, cari, from, to })`.
4. Alt başlık: "120 Alıcılar · <ctx.rangeText(aralık)>"; cari seçiliyse " · <Cari Adı>". Hesap adı ana hesapta `CHART`, alt hesapta `subNamesOf(store, { banka: ctx.canUser(user, "bank.reports") })` (server/lib/gl-names.mjs, iskelette hazır; `build` `(query, user)` alır).
   BANKA ADI YETKİSİ (2.4.3 C14): banka hesabı ve POS adları yalnız Banka Raporları yetkisine görünür; yetkisizde yalnız kod yazılır. İskelette `subNamesOf`, `glChoices` ve `hesapBaglami` ikinci parametre `{ banka }` alır (verilmezse ad gelir); alt başlıkta ve hücrede de uygulanır.
5. Sütunlar: Tarih · İşlem · Açıklama · Hesap · Cari · Borç · Alacak · Bakiye · Yön; türler `["", "", "", "", "", "money", "money", "money", ""]`.
   İlk satır HER ZAMAN "Devreden" (`rowMarks` "ara"): Tarih = `ctx.openingDay(from)`, İşlem "Devreden", Borç / Alacak boş, Bakiye mutlak değer, Yön "Borç" / "Alacak" (0'da boş). Öbür satırlarda işaret "".
   Satır: 0 olan Borç / Alacak hücresi boş; Bakiye mutlak değer + Yön. Tutar `ctx.money(kuruş / 100)`. Hesap hücresi `hesapHucresi(satır, { id }, baglam)`. Cari hücresi "Ad · Cari No" (aynı adlı iki cari ayırt edilsin; no yoksa yalnız ad); `plan:` satırında kartın adı; adlar satırlardaki kimlikler için TEK toplu sorguyla.
6. `footers` İKİ satır, elle verilir: "Dönem Toplamı" (Borç, Alacak) ve "Dönem Sonu Bakiyesi" (Bakiye, Yön); etiket Tarih sütununda. Toplam bütün satırlardandır (ekranda ilk 200, PDF'te ilk 20.000 satır görünse de).
7. Özet: Devreden · Dönem Borç · Dönem Alacak · Dönem Sonu Bakiyesi. Devreden ve son bakiyede tutarın ardına " B" / " A" (0'da harf yok).
8. BOŞ: dönemde satır yok ve devreden 0 ise hiç satır dönmez (var olan ipucu "Bu dönemde kayıt yok. Tüm Zamanları Göster" çıkar). Dönemde satır yok ama devreden varsa "Devreden" satırı ve toplamlar görünür.
9. `rowLinks(n)`: ilk n satır (Devreden dahil; o satır `null`) için hedef. Kimlik madde önekinden; tablo başına TEK toplu sorgu:
| Önek | Hedef | Nasıl bulunur | Yetki |
|---|---|---|---|
| `invoice`, `invoice-cancel` | `{ tur: "fatura", id }` | önekten sonrası; `invoices`'ta varsa | invoices.view |
| `plan`, `plan-close` | `{ tur: "taksit", id }` | önekten sonrası; `plans`'ta silinmemişse | plans.view |
| `plan-entry` | `{ tur: "taksit", id: plan_id }` | `plan_entries` | plans.view |
| `account` | `{ tur: "cari", id: account_id }` | `account_entries` | accounts.view |
| `cheque` | `{ tur: "cek", id: cheque_id }` | `cheque_events` | cheques.view |
| `cheque-deposit`, `cheque-withdraw` | `{ tur: "cek", id: cheque_id }` | `cheque_collections` | cheques.view |
| `stock`, `stock-open` | `{ tur: "stok", id: item_id }` | `stock_moves` | stock.view |
| `bank` | `{ tur: "banka", id }` | önekten sonrası; `fin_events`'te varsa | bank.view |
| `pos-commission` | `{ tur: "banka", id: event_id }` | `pos_sales` | bank.view |
| `cash`, `transfer` | `{ tur: "kasa" }` | sorgu yok | cash.view |
   Başka önek (voucher…, vat-offset…, doubtful…, payment ve ileride eklenecekler), bulunamayan / silinmiş kaynak ya da yetki yok → `null`. Tablo yoksa hata değil `null`. Çekin alış / veriş satırının maddesi `account:` önekiyle yazılır → düğme CARİYİ açar; tahsil / ciro / iade satırı `cheque:`tır → evrakı açar (ikisi de doğrudur). `invoice-cancel` öneki başka bir pakette doğar; burada yalnız tanınır.

### 3.3 Yevmiye (RD) — RC'ye GİRİLMEZ, çağrıları iskelette hazırdır
1. `yevmiyeSuz(entries, hesap)`: hesap boşsa `entries` AYNEN (aynı dizi). Doluysa 3.1/1'in hesap eşleşmesine göre en az bir satırı uyan maddeler, BÜTÜN satırlarıyla, aynı sırayla. Geçersiz kod 3.2/1'deki 400'ü verir.
2. `hesapHucresi(line, entry, baglam)` → `line.sub || line.account` (bugünkü yazı). `hesapBaglami(store)` → `{}`. İki rapor da hesabı YALNIZ bu işlevle yazar: KDV İndirim Dönemi etiketi ("191 (KDV İndirim Dönemi: Ocak 2027)") sonraki pakette yalnız bu iki işlevin içine eklenecek.

## 4. DOKUNULMAZ
RC, `financial-statements*`, app.mjs, report-files / report-pdf / xlsx-write, istemci dosyaları, hof-ui.css, gl-names.mjs (`tablo-m`nin) · GL, SNAP, server/routes/ledger.mjs (yalnız okunur) · Hesap Planı Mizanı ve süzgeçsiz Yevmiye'nin çıktısı · defterin hiçbir satırı. Eksik bir bağlantı görülürse kod yazılmaz, `tablo-m`ye / ana oturuma bildirilir.

## 5. KABUL HÜCRELERİ
ŞİRKET "Örnek Ticaret" (Bilanço Esası, KDV %20, bugün 31.12.2026): 10.11.2025 Deniz Yapı'ya hizmet 4.000 + 800 · 01.01.2026 Kasa açılışı 20.000 · 10.02 mal alışı 100 × 100 = 10.000 + 2.000 · 05.03 Deniz Yapı'ya 60 × 200 = 12.000 + 2.400 · 20.03 bu satıştan 5 adet iade 1.000 + 200 · 10.04 kira faturası 2.000 + 400 ·
30.04 Kasa'dan maaş 3.000 (Diğer Gider) · 02.05 Kasa → Banka 5.000 · 15.05 kredi faizi 500 (bankadan) · 01.06 demirbaş 6.000 + 1.200 · 10.07 Çınar Ticaret'e hizmet 1.000 + 200 · 01.10 Çınar'ın 1.200'ü şüpheliye + 1.200 karşılık · 01.12 değersiz 1.200 · KDV mahsupları 2025-11, 2026-02, 03, 04, 06, 07. Tahsilat / ödeme yok.
| # | Adım | Beklenen (elle) | Hangi yanlış kod hangi sayıyı verirdi |
|---|---|---|---|
| B1 | Büyük Defter 120, Bu Yıl | Devreden 4.800 B; bakiye 19.200 → 18.000 → 19.200 → 18.000; Dönem Toplamı 15.600 / 2.400; 4 hareket; son 18.000 B | devreden 0 alınırsa son 13.200 |
| B2 | 120, 01.08–31.12.2026: kilitsiz · kilit 31.12.2025 · kilit 31.03.2026 | üçünde de Devreden 19.200 B (4.800 + 14.400 − 1.200 + 1.200), Dönem 0 / 1.200, son 18.000 B | yalnız donmuş toplam: 0 · 4.800 · 18.000 |
| B3 | 120, 01.02–31.12.2026, kilit 31.03.2026 (from kapsamın içinde) | Devreden 4.800 B, Dönem 15.600 / 2.400 | donmuş toplam `date <= kapsam` alınırsa Devreden 18.000 |
| B4 | B2'nin üçüncü durumu, ayrıca bitmemiş eski kurallı dondurma koşusu 30.06.2026'ya kadar bekliyor (2.4.9 göç penceresi fikstürü) | aynı sayılar | `book({ from })` ara dilimi düşürür; kiranın hesabında (770, 01.08'den) Devreden 5.000 yerine 0 |
| B5 | Her ana hesap, Bu Yıl: Büyük Defter = Hesap Planı Mizanı satırı | ör. 190 5.400 / 4.000 → 1.400 B · 191 3.800 / 3.800 → 0 · 391 2.600 / 2.600 → 0 · 600 Devreden 4.000 A, 0 / 13.000 → 17.000 A | 600'de devir düşerse 13.000 A |
| B6 | 770 ↔ 770.90, Bu Yıl | 5.000 (iki satır) ↔ 3.000 (yalnız maaş) | alt hesap ana hesap gibi süzülürse 5.000 |
| B7 | 120 + Çınar Ticaret; sonra aynı adlı ikinci cari açılıp 700 borçlandırılır | 1.200 / 1.200 → 0; ikinci cari 700 B, ilki değişmez; Cari hücreleri numarayla ayrışır | adla süzülürse 1.900 / 1.200 |
| B8 | 770 + bir cari / 120 + olmayan cari / hesap "999" | 400 `buyuk-defter-cari` ve cümlesi / 404 / 400 `hesap-yok` | süzgeç sessizce düşer, bütün hesap gelir |
| B9 | Yeni caride aynı gün sırayla (KDV dahil) satış 1.200, bu satıştan iade 200, satış 300; 120 + cari; kilitsiz ve o gün kilitlenmiş | satır sırası Yevmiye'ninki; bakiyeler 1.200, 1.000, 1.300 | kimlikle ya da tutarla sıralanırsa ara bakiye değişir (ör. 300, 1.500, 1.300) |
| B10 | Yevmiye, hesap 391, Bu Yıl | 4 madde, 13 satır (iki satış 3 + 3, Mart mahsubu 4, Temmuz mahsubu 3); borç toplamı = alacak toplamı | süzgeç düşerse bütün yevmiye; yalnız 391 satırları gelirse 4 satır, toplam dengesiz |
| B11 | Yevmiye süzgeçsiz: JSON, PDF, Excel; önce / sonra | bayt bayt aynı | — |
| B12 | B1: ekran, PDF, Excel | aynı satırlar ve sayılar; Excel'de Borç / Alacak / Bakiye SAYI; "Devreden" satırı ve iki alt satır üçünde de var | alt satır verilmezse Bakiye boş, tek "TOPLAM" çıkar |
| B13 | 250 hareketli hesap | ekranda 200 satır; Dönem Toplamı ve son bakiye = Mizan; Excel'de 251 satır + 2 alt satır | toplam görünen satırlardan |
| B14 | Kayda Git: fatura, taksit tahsilatı, cari Borç Yaz, çek tahsili, banka işlemi, Kasa satırı; `bank.view`'i olmayan rol | doğru kart açılır; o rolde banka satırında düğme yok; KDV mahsup fişi satırında düğme yok; ön izlemede kaynak tablosu başına bir sorgu | satır başına sorgu; 403 veren düğme |
| B15 | 100 hesabı, 2024 (kayıt yok) / 255 hesabı, 01.07–31.12.2026 | satır yok, ipucu / yalnız Devreden 6.000 B ve toplamlar 0 / 0 | ikisinde de "kayıt yok" |
| B16 | "Tüm Zamanlar", 120 | Devreden 0 (Yön boş), Dönem 20.400 / 2.400, son 18.000 B; başlıkta 1976 geçmez | başlangıç günü ekrana yazılır |
| B17 | Sunucu saati 15.01.2027'ye alınır ve 500'lük Borç Yaz o gün yazılır (program ileri tarihli kaydı 400 `date-future` ile reddeder); 01.01–31.12.2026 ↔ Tüm Zamanlar | 2026 aralığında yok (18.000) ↔ 18.500 | bitiş süzülmezse 18.500 |
| B18 | (a) Mahsupsuz ayda (Aralık) cari Borç Yaz 300 silinir, Silinenler'den geri alınır. (b) Mahsupsuz ayda kesilmiş 1.000'lik fatura silinir, geri yüklenir | (a) silinince satır yok, geri gelince bakiye ilk hâli. (b) silinince satır yok; geri yüklenince de YOK (kesilmiş fatura "Etkisiz, İptal Edildi" döner — server/routes/trash.mjs:217) | (b)'de satırı geri getiren: 1.000 fazla |
| B19 | Muhasebe / izin verilmemiş Personel, Avukat | 200 / 403 (listede yok) | — |
| B20 | 002'de 100 hesabı | yalnız 002'nin hareketleri | 001 karışır |
| B21 | 2026 devredilmiş; 2027 dosyasında 120 | Bu Yıl: devir açılışı Dönem'de, son bakiye Mizan'ınki. "2026" aralığı: Mizan'la aynı sonuç ve ekranda "Bu dönemin hareketleri 2026 arşivinde" notu | — |
Hesap (B2): 4.800 (2025) + 14.400 (05.03) − 1.200 (20.03) + 1.200 (10.07) = 19.200; 31.03'e kadar 18.000. (B16): 4.800 + 15.600 = 20.400.

## 6. TESTLER
- YENİ: `test/buyuk-defter-255.test.mjs` (B1-B9, B13-B21) · `test/yevmiye-hesap-suzgeci-255.test.mjs` (B10, B11). B12 `tablo-m`nin çıktı katmanı birleşince koşulur. B11'in "önce"si 4dc6c5185'in ayrı kopyasından. B4'ün fikstürü için örnek: `test/donmus-defter-tur1-250.test.mjs`.
- BEKLENTİSİ DEĞİŞEN test: yok (katalog ve grup değişikliği `tablo-m`nin). Yeni testler iskelet kodunda KIRMIZI, nedeni "satır yok" okunur.
- DAR LİSTE: `defter-243-raporlar`, `donmus-defter-250`, `donmus-defter-tur1-250`, `donmus-defter-tur3-250`, `donmus-defter-kilit-ucu-250`, `yevmiye-sira-244`, `defter-243-stok-acilis`, `defter-243-vergi`, `raporlar-224`, `ux18-cek-fatura-244`, `devir-d3-uc`, `devir-kta-x-pos` + kaynak tarayıcılar (lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci).

## 7. KOMŞULAR (4dc6c5185 ağacında koşuldu)
- `git grep -ln "yevmiye\"" -- test` → Yevmiye raporunu okuyan testler: yukarıdaki dar liste + banka-210-gg-cari, banka-220-tahsile-ver-dogrulama / -tur2, cari-vade-245, devir-d4a6-kayit-tahsilati, raporlar-210-banka, donmus-defter-esdegerlik-250.mjs, mutabakat/motor.mjs, guvenilirlik/m30-fark.mjs, e2e/senaryo-c7b-kabul-250.mjs. Süzgeçsiz çıktı değişmediği için hepsi aynı kalmalıdır.
- Aynı sorguyu bekleyen yer: Mizan (`trial`), Alt Hesap Mizanı (`subTrialData`, server/lib/bank/accounts.mjs:1354) — alt hesap bakiyesi onunla da tutmalı (102.01). Yazım yok, para çekirdeğine dokunulmaz.

## 8. KILAVUZ (ana oturum yazar)
"Bir Hesabın Hareketlerini Görme: Raporlar › Tüm Raporlar › Büyük Defter; hesabı ve dönemi seçin. Kayda Git satırın kaydını açar." Görüntüsü değişen ekran: Yevmiye Defteri (yeni "Hesap" süzgeci).

## 9. BİLİNEN SINIRLAR
Devredilmiş yılın aralığında hareketler arşivdedir; ekran bunu söyler, PDF ve Excel söylemez (Mizan ve Yevmiye'de de bugün böyle) · Devredilmemiş dosyada gelir / gider hesabının Devreden'i önceki yılı da içerir (Mizan'la aynı) · Madde numarası ve "Nakli Yekûn" yazılmaz; çıktı yasal defter değildir · PDF en çok 20.000 satır, tamamı Excel'de · Eski sürümün yazdığı kaynağı bulunamayan satırda düğme yok.

## 10. DOSYA ALANI
YALNIZ: server/lib/account-ledger.mjs, server/routes/reports-defter.mjs, iki yeni test dosyası. fatura-1 daha sonra yalnız RD'nin `hesapHucresi` / `hesapBaglami` işlevlerine girer.

## 11. HIZ (100 bin satır, ana oturum ölçer)
Büyük Defter 120 ve 100, Bu Yıl: ≤ 3 sn (kilitsiz ve yıl sonu kilitli); araya yazım girmeden ikinci açılış önbellekten (< 0,2 sn; tek sonuçluk önbellek iskelette); hesap sürerken öbür istek en çok 50 ms bekler. `rowLinks` ve ad sorguları birlikte ≤ 50 ms. Yevmiye süzgeçsizken önceki süreyle aynı.

## 12. SIRA
1. İskelet commit'ini kendi ağacına al. 2. `accountLedgerOf` + B1-B9 testleri → commit, yedek dalı. 3. Rapor tanımı, toplamlar, hatalar → commit. 4. `rowLinks` → commit. 5. Yevmiye süzgeci → commit. 6. Dar liste, rapor. Ekran denemesi `tablo-m` birleşince ana oturumda.
