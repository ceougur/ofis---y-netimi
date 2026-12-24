# İŞ EMRİ `para-3` — taksit kartının Kalan'ı, yeni kart sınırı, kartı küçülten kural

Amaç: kartın üstündeki Kalan müşterinin gerçek borcunu göstersin; mevcut borca açılacak yeni kartın sınırı tek borç sırasından hesaplansın; iade kartı yalnız gereken kadar küçültsün. Devirden bağımsızdır, devirli dosyada da aynı kod çalışır.
Bu paket `para-1` birleşince başlar. Satır numaraları 4dc6c5185 ağacındandır; önceki paketlerden sonra kayar, işlev adıyla bul. "Kuyruk" = `buildObligations` (`server/lib/obligation-queue.mjs`), carinin bütün parasını borçlara dağıtan tek hesap.

## 1. KARARLAR
- S-254-KART-KALAN = B (kullanıcı, 22.12.2026, AYNEN: "Önerilerini yap"): "Alacak Yaz" ile kapanan tutar kartın üstündeki Kalan'dan düşer; 2.5.5'te, kendi kontrolüyle.
- S-255-9 = A (kullanıcı, 23.12.2026, AYNEN: "Hepsinde öneri"): alışla kapanan taksit de kartın Kalan'ından düşer (kart 900, aynı kişiden 100'lük alış → 800).
- Göstergenin adı (BAŞ MİMAR KARARI, plan F): bu tutar "İade ile Kapanan"a KATILMAZ; kendi adıyla, yalnız varsa görünür. Alış için ad kararda yazılı değildi: "Alış ile Kapanan" (BAŞ MİMAR KARARI, aynı kural).
- S-C5C-4 = A (kullanıcı): yeni kartın sınırı tek borç sırasından. SK-57 = A: "yeni kartın sınırı 600 — öbür kartın açık taksitleri ikinci kez taksitlendirilmez". SK-58 = A: yeni kart, karta girmemiş açık borcu tek borç sırasıyla taşır; göstergeler buna göre. SK-59 = A: taksitli faturanın taksitleri de "karta girmiş" sayılır.
- "Yeni Borç" kartının borcu da ikinci kez taksitlendirilmez (SK-57 = A'nın gerekçesi; BAŞ MİMAR KARARI, plan F). Bugün kabul ediliyor.
- S118 = B (kullanıcı) DEĞİŞMEZ: tahsilat formunun sınırı ve önerdiği tutar kartın KENDİ tahsilatlarına göre kalandır (kart 900, Alacak Yaz 100: karttan 850 KABUL edilir).
- S151 = B, S158 = A, S129 = A (kullanıcı) DEĞİŞMEZ: iade ve Değersiz "Tahsil Edilen" değildir; ekranda tek sayı.

## 2. BUGÜN NASIL (`server/routes/plans.mjs`)
- `shownTotals` (:426): Kalan = Toplam − Tahsil Edilen − İade ile Kapanan. Tahsil Edilen `collectedOf` (:411), iade `returnedOf` (:417) kuyruğun taksit satırlarından toplanır. Üç ekran da bunu kullanır: kart penceresi ve Taksitler listesi `withQueue` (:343), Cari Listesi `shownTotalsOf` (:437), cari kartı `queueSummaryOf` (:456).
- Kuyrukta taksiti kapatan Alacak Yaz / alış, `assemble`'daki taksit satırına ne `collected` ne `returned` olarak girer (`obligation-queue.mjs:1968-1969`; `payer.due` olan kapanış dışarıda) → taksitlerin Kalan toplamı 800, kartın üstündeki Kalan 900.
- `uncoveredDebt` (:835): sınır = bakiye − Σ yalnız Mevcut Borç kartlarının KENDİ kalanı (kartın kendi tahsilatına göre). Kart seçilmeden alınan paranın kapattığı taksit hâlâ açık sayılır; "Yeni Borç" kartı hiç sayılmaz. Çağıranlar: `assertCoverable` (:1142; yeni kart ~:1169, düzenleme ~:1252), `assertRestorable` (:1106), toplu kart (`server/routes/accounts.mjs:2185`).
- `trimCovers` (:1045): iadeden sonra Σ Mevcut Borç kartlarının kendi kalanı bakiyeyi aşarsa fazlayı en yeni karttan keser. Yeni sınırla açılan ikinci kartta bu ölçü yanlış fazla üretir. Çağıranlar: `routes/invoices.mjs` ~3186, ~3402; `routes/stock.mjs` 418 (`trimReturn`: 506, 589, 899).
- `routes/plan-transfer.mjs:157` aynı kuralın kopyasını taşır; yolu kapalıdır (Tablodan Aktar kalktı).

## 3. YAPILACAK
1. **Kuyruk satırı.** `assemble`'da taksit satırına (`installments` haritası, `returned`'ın yanına) iki alan: `nettedNote` (taksiti kapatan `payer.due` olan, ters olmayan kapanışlardan kaynağı Alacak Yaz satırı olanların toplamı) ve `nettedBuy` (kalan `payer.due` kapanışlar: alış faturası, alış kartı, faturasız alış). Yalnız sıfırdan büyükse yazılır (`byNote` gibi). Devir kalemi olarak gelen alacak, kaleminin türüne göre (Alacak Yaz / alış faturası). Devirden ÖNCE kapanmış pay, `para-1`'in yazdığı türlü taksit kapanışından (tahsilat, iade, Alacak Yaz, alış) bu iki alana girer (L19). Kapanış sırası, kalan, gecikmiş, `collected`, `returned` DEĞİŞMEZ; üst düzey sonuca alan eklenmez.
2. **`shownTotals`.** Yeni son iki değişken (Alacak Yaz, alış; varsayılan 0). Önce bugünkü `paid` ve `returned` hesaplanır; sonra `nettedNote`, sonra `nettedBuy` kartın geri kalanını aşmayacak biçimde kesilir; Kalan = Toplam − paid − returned − nettedNote − nettedBuy (en az 0). Dönüşe iki alan eklenir. `back` satırı (Taksit İadesi) bugünkü gibi toplanmaz. Eşitlik: Tahsil Edilen + İade ile Kapanan + Alacak Yaz ile Kapanan + Alış ile Kapanan + Kalan = Toplam (fazla tahsilat hariç).
   İki çağrı da (`withQueue`, `shownTotalsOf`) yeni toplamları verir; `totals`'a `nettedNote`, `nettedBuy` girer; `routes/accounts.mjs:305` `shownTotalsOfView` bu iki alanı da taşır. `splitShown` (avansa bölünmüş kart) Kalan'ı zaten kuyruktan alır: yalnız iki alanı geçirir. Kapalı, kalanı düşülmüş eski kart (`frozen`) AYNEN.
3. **Ekran** (`client/assets/hof-plans.js:520`; `hof-workspace.js:137`, `:178`): "İade ile Kapanan" kutusunun biçiminde, yalnız 0,005'ten büyükse: **Alacak Yaz ile Kapanan** ("tahsilat sayılmaz" alt yazısıyla) ve **Alış ile Kapanan** (aynı alt yazı). Kutu sayısı değiştiği için ızgara `has-returned` sınıfı gibi kutu sayısına göre 5, 6, 7 sütun olur (`hof-ui.css:6591`; dar ekranda :6802 düzeni). Taksit satırında Ödenen'in altındaki küçük yazı kalıbı: "Alacak Yaz 100,00" / "alış 100,00". Dar yerlerde (`hof-workspace.js`): "Alacak Yaz <tutar>", "Alış <tutar>".
   Sunucuda PDF / Excel / Rapor Merkezi kartın Kalan'ını aynı `totals`'tan okur; yeni sütun EKLENMEZ, yalnız sayı değişir.
4. **`uncoveredDebt`.** Kuyruk bir kez kurulur (`invoices().obligationsOf(accountId, () => account.ledger)`; `openByQueue`'nun kuralı: işlem içinde de çalışır, `legacyView` ya da hata varsa boş). Sonra: sınır = bakiye − Σ carinin BÜTÜN kartlarının (Mevcut Borç, "Yeni Borç", taksitli fatura) gösterilen Kalan'ı (`shownTotalsOf(plan, kuyruk).remaining`). `exceptPlanId`, kalanı düşülmüş kapalı kart bugünkü gibi atlanır; en az 0. Kuyruk kurulamazsa bugünkü formül. Taksit İadesi kalemi (`back`) kartın Kalan'ında yoktur: yeni borçtur, taksitlendirilebilir.
   Çağıranlar ve ret cümleleri AYNEN ("Carinin taksitlendirilebilecek borcu 600,00 TL; toplam bundan büyük olamaz. …"; "Bu carinin taksitlendirilecek borcu yok …"). `assertRestorable`'ın `− netPaid` düzeltmesi kalır.
5. **`trimCovers`.** İki ya da daha çok küçültülebilir Mevcut Borç kartı olan caride her kartın ölçüsü `min(bugünkü left, kartın toplamı − kuyrukta TAHSİL EDİLEN kısmı)` olur (`collectedOf(queue.get(plan.id))`). Kuyruk bir kez kurulur (`queue` değişkeni). Tek kartta davranış AYNEN (S140 = A, S151 = B'nin sayıları). Kesme sırası, `keep`, `keepShare`, bekleyen pay AYNEN.
6. **Devirli dosyada iadenin küçülttüğü kart (S-KD3-3 = a: devirli = devirsiz; `para-1`in rastgele ikizi buldu, 2.5.4'te de var).** Asıl faturası arşivde olan ocak iadesi, devredilmemiş dosyada Mevcut Borç kartını küçülten kuralın devirli dosyada da AYNI taksitleri yazmasını sağlamalı; bugün kart olduğu gibi kalıyor, taksitlerin vadesi ve Gecikmiş ayrışıyor (L21). Neden bu pakette bulunur (kuralın çağrıldığı yer eski yıl belgesini okumuyor); geçmiş `server/lib/devir/history.mjs`'ten okunur, kuyruk DEĞİŞMEZ. `test/devir-gecmis-rastgele-255.test.mjs`'teki `kartYazimi` istisnası bu düzeltmeyle kalkar.
7. **Geçen yıl belirli taksite sayılmış çek yeni yılda dönünce (S-KD3-3 = a: devirli = devirsiz; bağımsız göz `dk-para-3` buldu, 2.5.4'te de var).** Devredilmemiş dosyada karşılıksız dönen / iade edilen çekin kapattığı taksit yeniden açılır. Devirli dosyada taksit kapalı kalıyor, çekin tutarı döndüğü günün vadesiyle ayrı borç oluyor: bakiye doğru, kartın Kalan'ı ve Gecikmiş ayrışıyor (L22). Faturaya bağlı çekte `para-1` bunu yapıyor (`server/lib/devir/history.mjs`; `devir-yenile-cumle-255` P34): aynı yol taksite sayılmış çekte de çalışır. Kuyruğun kapama sırası DEĞİŞMEZ.
8. **Mahsup Et'te devrin özet satırı.** 'Devir — Borç Toplamı' ve 'Devir — Alacak Toplamı' açık kalem değil, kapanmış hareketlerin toplamıdır; Mahsup Et onları aday göstermez, istekle gelirse 409 `offset-devir-summary`, "Devrin özet satırı mahsup edilemez; listeden açık kalemi seçin." Devreden AÇIK kalem bugünkü gibi adaydır (L23). Eskiden yazılmış böyle bir mahsup olduğu gibi kalır.
9. `plan-transfer.mjs:157`: yalnız yorum: "yolu kapalı; kural değişti, açılırsa `uncoveredDebt` çağrılır".

## 4. DOKUNULMAZ
Kuyruğun kapama sırası, bakiye, Gecikmiş, defter; tahsilat sınırı ve formu (`ownRemaining`, "Tutar kartın kalanını aşıyor…"); Kartı Kapat'ın onayı (gösterilen Kalan'ı okur, kendiliğinden doğru olur); faturanın kendi kartının küçülmesi; toplu kart ekranının metinleri; `package.json`, `ci.yml`, kılavuz.

## 5. KABUL HÜCRELERİ
Tutarlar TL; kart taksitleri üç aylık, ilk vade ileride. "(koşuldu)" = beklenen sayı hazırlıkta geçici bir denemede de çıktı; bugünkü sayı gerçek kodda okundu.
| No | Adımlar | Beklenen | Yanlış kod ne verir |
|---|---|---|---|
| L1 (koşuldu) | "Yeni Borç" kartı 900; Alacak Yaz 100 | Kalan 800 dört yerde (kart penceresi, Taksitler listesi, cari kartı, Cari Listesi); taksitler 200, 300, 300; "Alacak Yaz ile Kapanan" 100; Tahsil Edilen 0; bakiye 800 | bugün 900; iadeye katan kod "İade ile Kapanan" 100 |
| L2 (koşuldu) | L1 + karttan 850 | KABUL; Tahsil Edilen 850, Kalan 0, Alacak Yaz ile Kapanan 50; bakiye −50 | sınırı da düşüren kod 850'yi reddeder; kesmeyen kod Kalan −50 ya da toplam 950 |
| L3 (koşuldu) | kart 900; aynı kişiden 100'lük alış faturası | Kalan 800, "Alış ile Kapanan" 100, "Alacak Yaz ile Kapanan" YOK | bugün 900; tek adla yazan kod "Alacak Yaz" der |
| L4 (koşuldu) | kart 900; Alacak Yaz 100, bağsız tahsilat 200, 50'lik alış | Tahsil 200, Kalan 550, Alacak Yaz 100, Alış 50; bakiye 550 | bugün Kalan 700; ikisini aynı kutuya koyan 150 |
| L5 (koşuldu) | "Yeni Borç" kartı 900; stoktan faturasız iade 100 | bugünkü gibi: İade ile Kapanan 100, Kalan 800; yeni kutular yok | iadeyi iki kez düşen Kalan 700 |
| L6 (koşuldu) | kart 900; 500 bağsız tahsilat, Alacak Yaz 700 (carinin borcunu aşar) | Kalan 0; Tahsil 500, Alacak Yaz 400; bakiye −300 | kesmeyen kod toplamı 1.200 yapar |
| L7 (koşuldu) | fatura 900; Mevcut Borç kartı 600; bağsız 600; fatura 600 | yeni kart 900 ve 600,01 RET ("… 600,00 TL …"), 600 KABUL; sonra kartların Kalan'ı 300 ve 600, bakiye 900 | bugün üçü de RET (sınır 300,00) |
| L8 (koşuldu) | L7 + Alacak Yaz 100 | bakiye 800; Kalan 200 ve 600; kart tutarları 600 ve 600 (kart küçülmez) | Kalan'ı düşmeyen 300 / 600 |
| L9 (koşuldu) | L7; 100'lük yeni fatura; o faturaya satıştan iade 100 | kart tutarları 600 ve 600, Kalan 300 ve 600; bakiye 900 | `trimCovers`'ı eski ölçüyle bırakan kod ikinci kartı 300'e indirir |
| L10 (koşuldu) | L7 + stoktan faturasız iade 100 | bakiye 800; toplam kesinti tam 100 (kart tutarları toplamı 1.100), kartların Kalan toplamı 800 | eski ölçü 400 keser (toplam 800) |
| L11 (koşuldu) | fatura 600 + fatura 300 + tek taksitli fatura 300, hepsi aynı gün | yeni kart 1.200 ve 900,01 RET, 900 KABUL; karta 300 ödenince bakiye 900, kart Kalan 600, taksitli fatura 300 | taksitli faturayı saymayan kod 1.200'ü kabul eder (bugün de doğru: gerileme) |
| L12 (koşuldu) | "Yeni Borç" kartı 900; Mevcut Borç kartı 900 denenir | RET "Bu carinin taksitlendirilecek borcu yok …" | bugün KABUL: iki kart 900 + 900, bakiye 900 |
| L13 (koşuldu) | L12'de cariye ayrıca Borç Yaz 200 | 200 KABUL, 200,01 RET | "Yeni Borç" kartı olan caride hepsini reddeden kod |
| L14 (koşuldu) | fatura 900; tek Mevcut Borç kartı 900; bağsız 500; Alacak Yaz 100 | Tahsil 500, Kalan 300, bakiye 300; kart tutarı 900 | bugün Kalan 400 |
| L15 (koşuldu) | L14'ün ilk üç adımı + stoktan faturasız iade 100 | bugünküyle aynı: kart tutarı 300, Tahsil 0, Kalan 300, bakiye 300 | tek kartta da yeni ölçüyü kullanan kod kart tutarını 800 yapar |
| L16 | L7'deki ikinci kart silinir, sonra geri yüklenir; arada bağsız 400 alınırsa | arada para yoksa geri gelir; 400 alınmışsa RET (taksitlendirilebilecek 200,00, kartın kalanı 600,00) | sınırı eski formülle okuyan ilkini de reddeder |
| L17 (koşuldu) | L7'nin ikinci kartında Kartı Kapat, Borçta Kalsın | onaydaki kalan 600,00; kapandıktan sonra yeni kart sınırı 0 | kapalı kartı saymayan 600'ü yeniden açtırır |
| L18 | toplu kart ("bakiye" seçeneği) L7'nin carisinde | açılan kart 600 | bugün 300 |
| L19 | L1 ve L7 devredilmiş dosyada (05.01.2027), aynı adımlar devirden önce | L1 ve L7'nin aynı sayıları; Alacak Yaz ile Kapanan 100 | devir kalemini "alış" sayan kod adı değiştirir |
| L20 | rastgele 200 cari (kart, bağlı / bağsız tahsilat, Alacak Yaz, alış, iade) | her kartta gösterilen Kalan = kuyruktaki taksit kalanları + bölünmemiş açık kısım; eşitlik (3.2) tutar | herhangi bir kapanış türünü unutan kod |
| L21 (koşuldu, 24.12.2026) | 11.11.2026 fatura 250 (vade 10.02.2027); 20.11 fatura 250 (vade 20.12); 03.12 Mevcut Borç kartı 300 = 3 × 100, ilk vade 20.12; 13.12 ilk faturaya bağlı tahsilat 100; 19.12 karttan 50; DEVİR; 11.01.2027 ilk faturadan iade 200 | bakiye 150; taksit kalanları 50, 50, 50; Gecikmiş 20.01'de 50, 20.02'de 100 (devredilmemiş dosyanın sayıları) | bugün 0, 50, 100; Gecikmiş 0 ve 50 |
| L22 (koşuldu, 24.12.2026) | 10.11.2026 "Yeni Borç" kartı 3 × 200 (ilk vade 10.01.2027); 12.12 birinci taksite sayılan 200'lük çek (vade 15.01); DEVİR; 12.01.2027 çek Karşılıksız | bakiye 600; kartın Kalan'ı 600, birinci taksit yeniden açık; 12.01'de Gecikmiş 200 (devredilmemiş dosyanın sayıları) | bugün Kalan 400, Gecikmiş 0, 200'lük ayrı borç |
| L23 (koşuldu, 24.12.2026) | 10.11.2026 fatura 500 (vade 10.12); 20.12 tahsilat 200; DEVİR; 08.01.2027 alış faturası 150; onun Mahsup Et'i | aday yalnız devreden 300'lük açık kalem; özet satırının kimliğiyle istek 409, satır yazılmaz; açık kalemle 150 KABUL | bugün 'Devir — Borç Toplamı' 200 aday, 150 kabul |
"Hangi yanlış kod geçerdi?" L22'yi, çeki hep yok sayan kod da geçer: çek tahsil edilince (15.01, aynı veri) taksit kapalı KALMALI. L1'i, Kalan'ı cari bakiyesine eşitleyen kod da geçer: L8 (iki kart) ve L11 düşürür. L7'yi, sınırı bakiye − ilk kartın Kalan'ı yapan kod geçer: L12 ve L11 düşürür. L9'u, `trimCovers`'ı hiç kesmeyen kod geçer: L10 düşürür.
L7'den sonra kartların Kalan'ı 300 / 600 ÇIKMAZSA kuyruğa dokunma, DUR ve rapor et.

## 6. TESTLER
- Yeni: `test/kart-kalan-sinir-255.test.mjs` (L1–L21), `test/devir-cek-taksit-255.test.mjs` (L22, L23; ikizle karşılaştırma `test/fixtures/ikiz-255-ortak.mjs`); `test/e2e/senaryo-kart-kalan-255.mjs` (L1, L3, L4, L7: ekrandan; yeni kutunun yazı ailesi, punto ve yüksekliği "İade ile Kapanan" kutusuyla hesaplanmış stilde aynı; 390 ve 1.366 genişlikte taşma yok). `ci.yml`'ye ekleme ana oturumun işidir, raporda söyle.
- Eski kodda KIRMIZI ve nedeni okunur: L1, L3, L4, L6, L7, L8, L12, L13, L14, L18, L19, L21, L22, L23. L9, L10, L16, L17 eski kodda L7'nin ikinci kartı açılmadığı için düşer (neden ayrıca yazılır). Gerileme bekçisi: L2'nin kabulü, L5, L11, L15.
- Beklentisi değişecek testler: yalnız Alacak Yaz / alış ile kısmen kapanmış kartın Kalan'ını ya da eski sınırı sabitleyenler (dayanak S-254-KART-KALAN = B, S-255-9 = A, S-C5C-4 = A, SK-57). Her biri raporda "test adı · satır · önce → sonra · karar" diye yazılır; başka nedenle değişecekse DUR. Kâhin: cari kâhininin "Kart kalan = toplam − ödenen" okuması ve sürücüdeki sınır kuralı `kb-1` paketinin işidir, kâhin dosyasına DOKUNMA; kâhin adımında düşen satırı raporla.
- Dar liste: yeni dosya; `c7b-tur3-kart-250`, `c7b-tur3b-borcta-kalsin-250`, `c7b-kart-kapat-onay-250`, `c7bfix-kart-kapat-kuyruk-250`, `dkfix-s234-kapali-kart-250`, `g1-iade-kapanan-253`, `g1-kart-notlari-253`, `g1-tahsilat-siniri-253`, `d4-tahsilat-formu-254`, `d5-iade-son-taksit-254`, `p1-ikinci-kesim-254`, `p1b-iade-taksit-253`, `p1f-kapali-kart-buyutme-253`, `ks413-iade-taksit-253`, `iade-210`, `iade-210-fazla-tahsilat`, `izt4-s255-bagli-odeme-250`, `tyk-birlesik8-ekranlar-250`, `tyk-birlesik8-iade-250`, `plans`, `supheli-kuyruk-defter-250`, `iki-kart-devir-254`; `npm run test:mutabakat`, `npm run test:guvenilirlik` (kısa biçim), `npm run test:kahin-cari`; `yazim-duzeni`, `ci-kapi-listesi`, `lisans-servisi-izolasyonu`, `platform-tasinabilirlik`, `kanit-araci`.

## 7. KOMŞULAR
`git grep -lE "shownTotals|totals\.remaining|queueRemaining" -- test` · `git grep -lE "uncoveredDebt|cover-exceeds|taksitlendirilebilecek" -- test client` (dört test dosyası: `devir-d3-gercek-veri`, `ks413-iade-taksit-253`, `mutabakat/motor`, cari kâhini) · `git grep -l "trimCovers\|trimReturn" -- server test`. Kartın Kalan'ını okuyan öbür yerler elle açılır: Rapor Merkezi Taksit Kartları, kart PDF'i ve Excel'i, mobil özet, WhatsApp / Ödeme Hatırlatma önizlemesi, tablodaki kayıt penceresi.

## 8. KILAVUZA GİRECEK CÜMLE
- "Kartın Kalan'ı müşterinin o karttan kalan gerçek borcudur; Alacak Yaz ve alışla kapanan tutar ayrı kutuda görünür."
- "Mevcut borca yeni kart açarken başka karttaki açık taksitler sınırın dışında tutulur."
Görüntüsü değişen ekranlar: taksit kartı penceresi (yalnız Alacak Yaz / alış varsa yeni kutu), Taksitler listesi ve cari kartında Kalan sayısı.

## 9. BİLİNEN SINIRLAR
- Tahsilat formu kartın kendi tahsilatına göre kalanı önerir (S118 = B): Kalan 800 görünürken 850 kabul edilir, fazlası carinin alacağı olur.
- 2.5.3 / 2.5.4 ile devredilmiş (geçmişi olmayan) dosyada, devirden önce Alacak Yaz / alışla kapanan pay bugünkü gibi 'Tahsil Edilen'de kalır; Kalan doğrudur. Devri Yenile düzeltir.
- Tek Mevcut Borç kartında, bağsız tahsilattan sonra gelen faturasız iade kart TUTARINI bugünkü gibi iadeden fazla küçültebilir; Kalan ve bakiye doğrudur.
- Bu sürümden önce açılmış, borcu iki kez taksitlendiren kart çifti ("Yeni Borç" + Mevcut Borç) kendiliğinden düzelmez.

## 10. DOSYA ALANI
`server/routes/plans.mjs` (`para-1`'in "taksit ödendi" değişikliğinden sonra), `server/lib/obligation-queue.mjs` (yalnız taksit satırının iki alanı ve 3.7'nin geçmiş kapanışı), `server/lib/obligation-input.mjs` ve `server/lib/devir/history.mjs` (yalnız 3.6–3.7), `server/routes/invoices.mjs` (yalnız Mahsup Et'in aday süzgeci ve reddi), `server/routes/accounts.mjs` (yalnız `shownTotalsOfView`), `server/routes/plan-transfer.mjs` (yorum), `client/assets/hof-plans.js`, `client/assets/hof-workspace.js`, `client/assets/hof-ui.css` (ekran paketleriyle aynı dosyaysa onlardan sonra), yeni iki test. Göç YOK.

## 11. HIZ
Yeni kart ve düzenleme bir kuyruk kurar (tek cari). TOPLU KART ("bakiye") cari başına kuyruk kurmamalı: `uncoveredDebt`'e hazır kuyruk verilebilir olmalı ve toplu yolda `obligationsOf`'un toplu eşi bir kez okunur; 1.484 cariyle ön izleme önce / sonra ölçülür (saniye düzeyinde kötüleşen birleşmez). `trimCovers` tek kartta kuyruk kurmaz. Taksitler listesi ve Cari Listesi önce / sonra aynı kopyada.

## 12. SIRA (her parça commit + kendi yedek dalı)
1) L1–L20 yazılır, eski kodda kırmızılar okunur · 2) 3.1–3.2 + L1–L6 · 3) 3.4 + L7, L11–L13, L16–L18 · 4) 3.5 + L8–L10, L15 · 5) 3.3 ekran + e2e, ekran görüntüsüne bakılır · 6) L19–L20, komşular. DÖNGÜ FRENİ: tek tur; tur sonunda ana oturum tam test koşar; aile başına en çok iki tur.
