# DAR KONTROL dk-g1b — 2.5.3 G1b (t253-g1-aday 7a6a3044f .. t253-g1b-aday 816a18861)

SÜREN KOŞU: yok (bütün koşular bitti).

## SONUÇ (üç cümle) ve HÜKÜM
G1b'nin para iddiası doğrulandı: Selim zinciri + kapsayan kart + kendi kartı + kilitli iade verisinde Cari Listesi, Vade Takip, Nakit Akışı, mizan, defter, Mutabakat Testi, ekstre, faturalar, kartlar ve tahsilatın kabul / ret kararı t253-g1-aday = t253-g1b-aday (yalnız `lockCutRest` ve `totals.collectLeft` gösterim alanları farklı); kilit kesimi notu, ayrı 'İade ile Kapanan' kutusu ve Hareketler sayacı kararlarla uyumlu.
Ama kart penceresinin '+ Tahsilat' formu, kapsayan Mevcut Borç kartında (3 taksit, kilitli iade 300; GERÇEK akan saatle) sıradaki taksitin satırda iade ile kapalı olduğunu artık söylemiyor: 'Kalan ₺600,00 · sıradaki 1. taksit ₺300,00 (5 gün gecikti)' yazıyor, aynı pencerede 1. taksit 'Ödendi' ve 'Geciken ₺0,00 · 0 taksit' (t253-g1-aday: '(carinin avansıyla kapalı görünüyor)').
**KARARA AYKIRI ya da GERİLEME bulgusu VAR: 1 (GERİLEME / ORTA — cümle; para sayısı değil). YÜKSEK YOK.**

## BULGULAR

### B-1 — GERİLEME / ORTA (yorum 4): form 'sıradaki taksit' cümlesi satırla ve Geciken göstergesiyle çelişiyor
- Dosya: `client/assets/hof-plans.js` editEntry (t253-g1b-aday satır ~800–815): `ownTotalLeft` artık `totals.collectLeft`; `covered = ownTotalLeft − queueRemaining` bu sınıfta 0 → `nextState` (satır ~811) yalnız `covered > 0.005` iken 'kapalı görünüyor' açıklamasını yazıyor, yoksa `dayLabel(ownNext.days)`. `ownNext` kartın KENDİ hesabından (1. taksit, kendi kalanı 300); satır kuyruktan (1. taksit iade ile kapalı).
- Veri (programın API'si; akan saat `now: "2027-01-20T10:00:00"`, TZ Europe/Istanbul ve UTC aynı): F 01.12.2026 900 (açık) · Mevcut Borç kartı 900, 3 × 300, ilk vade 15.01.2027 (ya da 01.02.2027) · kilit 31.12 · 10.01.2027 F'ye bağlı iade 300 (1 adet).
- Ekran (betik `docs/kanit/2026-12-21/dk-g1b/c-ekran.mjs`, `AKAN=1 ILKVADE=2027-01-15`; çıktı `c-gec-{t,g1b}-ist.txt`; görüntüler `g1b-kapsayan-geciken-form.png`, `t-kapsayan-geciken-form.png`):
  | | t253-g1-aday | t253-g1b-aday |
  |---|---|---|
  | gösterge | Toplam 900 · Tahsil Edilen 0 · Kalan 600 · Geciken 0,00 · 0 taksit | aynı (+ ayrı İade ile Kapanan 300) |
  | 1. taksit satırı | 15.01.2027 · iade / değersiz ₺300,00 · ₺0,00 · Ödendi | aynı |
  | form cümlesi | 'Kartın kendi tahsilatlarına göre kalanı ₺900,00 · sıradaki 1. taksit ₺300,00 (carinin avansıyla kapalı görünüyor)' + 'Carinin avansı bu kartın 300 TL'sini kapatıyor' | **'Kalan ₺600,00 · sıradaki 1. taksit ₺300,00 (5 gün gecikti)'**, not yok |
  İlk vade 01.02.2027 verisinde g1b: '(12 gün kaldı)' ↔ satır 'Ödendi' (`c-akan-g1b-ist.txt`). API + istemci formülü kopyası: `b-form-siniri.mjs kapsayanGeciken` → g1b `gün -5; satır: paid kalan 0`.
- Gerçekten hata mı: EVET. Sınır (Kalan 600), öneri (300) ve kapsama notunun kalkması doğru (S118 = B; KS41-2 = B / KS42-1 = A — 'carinin avansı' notu iade için yanlıştı). Ama aynı pencerede form '5 gün gecikti' derken gösterge 'Geciken ₺0,00 · 0 taksit' ve satır 'Ödendi' diyor — S129 = A / S142 = A 'ekranda tek sayı' ile çelişen cümle; t253-g1-aday'da satırın kapalı olduğu (yanlış nedenle de olsa) söyleniyordu, G1b bunu kaldırdı. Para yazılmıyor: 300 'En Eski Açık Taksite' kabul ediliyor (200), sonra 1. taksit para ile, iade 3. taksite kayıyor (`b2-g1b-ist.txt`: sonra `1:30000/0/0/paid … 3:0/0/30000/paid`, Gecikmiş 0) — yani cümlenin yanlış olan kısmı yalnız gecikme / kalan gün iddiası.
- Neden testler yakalamadı (ders 14 / 59): `test/e2e/senaryo-g1-kart-253.mjs` ve `test/g1-tahsilat-siniri-253.test.mjs` kapsayan kartı TEK taksitle kuruyor (sıradaki taksit kısmen açık — çelişki olmaz) ve saat SABİT (`fixed: true`): sabit saatte kilit ile iade aynı anda yazılıyor ve iade kartın SON taksitini kapatıyor (aşağıda S-1) — 1. taksit 'Bekliyor' kaldığı için cümle doğru görünüyor. Akan saatte (gerçek kurulum) iade İLK taksiti kapatıyor.
- En küçük düzeltme önerisi: `nextState`'in 'kapalı görünüyor' dalını `covered`'dan bağımsız yapmak — `nextRow.remaining < ownNext.remaining − 0,005` ise nedeni satırdan seç: `nextRow.returned > 0` → '… iade ile kapalı görünüyor' (kısmi ise '₺X kadarı iade ile kapalı görünüyor'), değilse bugünkü 'carinin avansıyla'. Sınır / öneri / not AYNEN. Kabul verisi: 3 taksitli kapsayan kart, akan saat, ilk vade geçmiş (yanlış kod '5 gün gecikti' yazar).
- (Aynı kök, DÜŞÜK, önceden de çelişkili) mevcut tahsilatın DÜZELT formu: kapsayan kart + iade 300 + tahsilat 600 → g1b 'Kalan ₺0,00 · sıradaki 3. taksit ₺0,00 (71 gün kaldı)', t253-g1-aday 'Kalan ₺300,00 · sıradaki 3. taksit ₺300,00' (satır 3 iki kodda da 'Ödendi'). Sunucunun düzeltme kuralı (P1b: 'update' bugünkü kuralla) iki kodda da 600 → 600,01'i KABUL ediyor (`b-g1b-utc.txt kapsayanDuzelt`); formun tutar alanı kendi tutarı (600) — sınır küçülüp öneri bozulmuyor, yalnız tanıtım cümlesi.

## KULLANICIYA SORULMALI
Yok (B-1 karar metniyle çözülüyor; S-1 bu farkın konusu değil — ana oturuma not).

## NE ARA — satır satır
- (a)(1) kilit kesimi notu — DENENDİ (`a-kilit-notu.mjs`, iki TZ, t / g1b / taban): Selim kart bugün 600 (tam) → g1b cari + fatura `rest true` (t: alan yok); kart 0 → iki kodda true; kart kilitten SONRA ama bağlı tahsilattan ÖNCE (05.01) tam ödenmiş → g1b true (kilit gününde kart açıktı; doğru); kilit 31.12 → 12.01'e ileri alınıp kart 11.01'de ödenince → g1b true (kesimin kilidi `bagLock` = 31.12; cümle iki okumada da doğru); kilit 30.06'ya geri → kesim yok, iki kodda aynı. Kesim tutarı 300, bakiye, gecikmiş, SKF2 açığı her durumda t = g1b = taban. Kendi kartlı (taksitli) faturaya bağlı tahsilat sunucuda 409 ('Bu fatura taksitli…') — kesim bu sınıfta oluşmuyor (DENENEMEZ). Fatura penceresinde kesinti alanları `amount|date|id|label` AYNEN (`rest` sızmıyor). Cari kartı ve fatura penceresi aynı işareti veriyor.
- (a)(2) ayrı kutu — DENENDİ (ekran, `c-ekran.mjs`, genişlik 1440 ve 600): kendi kartında Toplam 900 · Tahsil Edilen 300 · %33 · İade ile Kapanan 300 · Kalan 300 · Geciken 0; beş kutu aynı satırda, çerçeve / köşe / iç boşluk / zemin / yükseklik (106) komşuyla aynı; 600 px'te ikişerli, yatay taşma yok (scrollWidth = clientWidth). Taksitte 'İade ile Kapandı', Hareketler'de iade satırı: karar 203'ün dört parçası karşılanıyor (görüntü `g1b-kendi-kart-genis.png`, `g1b-kendi-kart-dar.png`).
- (a)(3) sayaç — DENENDİ (ekran): g1b 'Hareketler 2 · Tümü 2 · Tahsilat 1 · Ödeme / İade 0' (t: 1 / 1 / 1 / 0); iade satırı yalnız Tümü'de görünüyor → her süzgeçte sayı = satır (koddan + ekran sayıları; çiplere tıklanarak satır sayılmadı).
- (a)(4) form sınırı — DENENDİ (`b-form-siniri.mjs` iki TZ; ekran): form sınırı = sunucu sınırı = cari kartının seçicisi her sınıfta: kapsayan + iade 300 → 600 (600,01 → 409); + kart seçilmeden 100 → 500; iade 600 → 300 (300 kabul); kart önce 300 + iade 300 → 300 (t253-g1-aday formu 600 önerip 409 alıyordu); kapsayan 600 (fatura 900) → 600; kendi kartı tutulan pay → 300; kendi + bağsız 100 → 300 (kapsama notu 100 — carinin parası, doğru); iadesiz kapsayan → 900 (alan = kendi kalanı). Kapsama notu yalnız carinin parası varken. Sorun: B-1.
- (b) eşdeğerlik — DENENDİ (`f-esdeger.mjs`, `f-fark.txt`): g1-aday → g1b: Cari Listesi, Vade Takip, Nakit Akışı, mizan, ledger, Mutabakat Testi, overview, ekstre (3 cari), faturalar, kartlar AYNI; farklar yalnız `lockCutRest` (fatura / cari satırı) ve `totals.collectLeft`; `dues.version` imzası farklı (t ↔ taban arasında da farklı — sayı değil). Taban → g1b: ek olarak G1'in Tahsil Edilen / İade ile Kapanan ayrımı (KARARLA AÇIKLANAN — S-K4B3-1 = C). Ret / kabul ve iletiler aynı (`b-*-ist.txt` 'ret').
- (c) komşular — DENENDİ (git grep): `lockCuts` okuyan yalnız routes/accounts.mjs, routes/invoices.mjs (alanı soyuyor), hof-invoices.js; `collectLeft` okuyan hof-accounts.js (seçici), hof-plans.js (form); bulut / mobil / PDF / Excel / yedek okumuyor. Hız: kesim başına bir taksit kapanışı taraması — kuşku yok, ölçülmedi (HIZ İLKESİ).
- (d) eski sürüm verisi — DENENDİ (`d-eski-veri.mjs`: v2.5.2'nin GERÇEK koduyla API'den yazıldı, kopyası t ve g1b ile açıldı): Selim (kart 16.01'de tam) g1b `rest true` / t yok, kesim 300, bakiye 0; v2.5.2'nin küçülttüğü kapsayan kart (600, 2 taksit) g1b collectLeft 600, fazla → 409; kendi kartı tutulan pay 300; bütün sayılar t = g1b.
- (e) görünüm / yazım — DENENDİ: 'İade ile Kapanan' (bağlaç küçük) + cümle düzeninde alt yazı; geniş ekranda alt yazı iki satıra kırılıyor, kutu yüksekliği komşularla aynı (106).

## BAŞ MİMAR YORUMLARI (1)–(7)
- (1) UYUYOR: ölçü kesimin kendi kilidinin günü (`bagLock`); B 179'un 'faturanın yalnız kart dışı kısmı kapanmıştı' olgusunu kart sonradan ödense de koruyor; kart kilitten önce ödenince eski cümle (doğru). Devirli dosya DENENMEDİ.
- (2) UYUYOR (karar 203'ün dört parçası ekranda; ders 57 ölçüleri aynı). Değersiz Alacak'ın aynı kutuda olması S151 = B / S158 = A'nın adlandırmasıyla (`returned` = 'İade ile Kapanan', Değersiz dahil) uyumlu — KARARLA AÇIKLANAN. Kayıt sayfası 'Taksit Planı' alt yazısı (Z2): para sayısı aynı, karar aykırılığı değil; ancak S142 = A 'kart penceresiyle aynı görünüm' dediği için G1b'den sonra iki görünüm ayrıştı → SONRAKİ SÜRÜME (görünüm hizalaması).
- (3) UYUYOR; 'Ödeme / İade 0' çipi iade satırını göstermiyor — öneri (SONRAKİ SÜRÜME): çip adı ya da ayrı 'İade ile Kapanan' çipi.
- (4) Sınır doğru; B-1 (sıradaki taksit cümlesi) GERİLEME / ORTA. Düzeltme formunda sınır küçülmüyor (tutar alanı kendi tutarı); tanıtım cümlesi DÜŞÜK (önceden de çelişkili). Kayıt sayfasından açılan form EKRANDAN denenmedi (API (a3) ana oturumda).
- (5) Liste tam: ci.yml adım + `--beklenen` (2 yer), release.yml, package.json; kilit3-takvim beklentisi yeni cümleye. Eksik / fazla yok.
- (6) Ders 59: `g1-tahsilat-siniri-253` (a1–a5) istemci formülünün KOPYASIYLA sınıyor — istemci kodu değişirse yakalamaz; e2e adımı yalnız tek taksitli kapsayan kartın önerisini / 'Kalan' cümlesini okuyor ve SABİT saatle — B-1'i (çok taksit + akan saat) geçirirdi. `g1-kart-notlari-253`'ün üç durumu ayırt edici; 'kart kilitten sonra ama bağlı tahsilattan önce ödendi' ve 'kilit ileri alındı' durumları testte yok (program doğru davranıyor — bu kontrolde koşuldu).
- (7) D2 (ilerleme çubuğu %33 = yalnız para) tutarlı; D3 / rapor sütunları bu farkta değişmedi; D4 (iade formunda boş satır alt yazısının ' · ' ile başlaması) TABANDA da var (`' · En çok null Adet · 0 yazılırsa…'`) → önceden var, B'ye — süzgeç doğru.

## DOĞRULANMADI
- S-1 (önceden var, bu farkın konusu DEĞİL — ana oturuma not): aynı veri SABİT saatte (kilit ve iade aynı an) iadeyi kapsayan kartın SON taksitine, AKAN saatte İLK taksitine yazıyor; ilk vade geçmişse Gecikmiş Borç sabit saatte 300, akan saatte 0 (taban t253-g1-taban'da da aynı — `e-sabit-akan.txt`). Kök neden okunmadı (yazım anı = kilit anı eşitliği). Gerçek kurulumda iki işlem aynı anda olmaz; ama G1 / G1b testleri ve e2e bu eşitlik sınıfında koşuyor (ders 14).

## DENENMEYEN
- Devirli dosyada kilit kesimi notu; aynı ödemenin birden çok faturada kesimi (ürün yolu bulunamadı); kayıt sayfasından açılan formun ve Taksitler tablosundaki ₺ düğmesinin ekrandan denenmesi (API / formül kopyasıyla 'taksitButonu' önerileri okundu: kapsayan + iade 300 → 300 / 300 / 300); çiplere tıklanarak satır sayımı; büyük veride hız ölçümü (kuşku yok).

## SONRAKİ SÜRÜME (20.11 kuralı)
- Kayıt sayfası 'Taksit Planı' bölümünü kart penceresinin ayrı kutusuyla hizalamak (S142 = A 'aynı görünüm').
- 'Ödeme / İade' çipinin iade satırını saymaması (ad / ayrı çip önerisi).
- Kapsayan kartta iadenin kapattığı taksit 'Ödendi' (kendi kartında 'İade ile Kapandı') ve Hareketler'de iade satırı yok; gösterge 'İade ile Kapanan 300' — G1'in kapsamı (karar 203 'taksitli fatura'), bu fark değiştirmedi.
- Düzelt formunun tanıtım cümlesi (B-1'in DÜŞÜK yanı); sunucunun düzeltmede kapsayan kartın görünen Kalan'ını aşan tutarı kabul etmesi (P1b 'update bugünkü kural' — önceden var).
- Testlerin sabit saatle eşitlik sınıfında koşması (S-1).

## OKUNAN DOSYALAR
CLAUDE.md; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md; docs/devir/2.5.3-DEVAM/dk-g1b-istem.txt; dk-g1b-girdi.md; fark (client/assets/hof-plans.js, hof-ui.css, server/lib/obligation-queue.mjs, server/routes/accounts.mjs, invoices.mjs, plans.mjs, .github/workflows/ci.yml, release.yml, package.json, test/e2e/senaryo-g1-kart-253.mjs, senaryo-kilit3-takvim-252.mjs, test/g1-kart-notlari-253.test.mjs, g1-tahsilat-siniri-253.test.mjs); okunan komşu kod: obligation-queue.mjs (queueOnce kesim bloğu, assemble, coveredLeftOf, close), plans.mjs (roomOf / assertRoom başı), accounts.mjs (collectLeft bloğu), hof-accounts.js (lockCutNote), hof-invoices.js (lockCutHtml, iade satırı alt yazısı — taban ve g1b), test yardımcıları (banka-210-ortak, banka-220-pos-ortak, helpers, fixtures/kilit3-zincir).

## KANIT
Betikler ve ham çıktılar: docs/kanit/2026-12-21/dk-g1b/ (a-kilit-notu.mjs, b-form-siniri.mjs, c-ekran.mjs, d-eski-veri.mjs, f-esdeger.mjs; *-ist.txt = Europe/Istanbul, *-utc.txt = UTC; f-fark.txt; e-sabit-akan.txt; görüntüler).
