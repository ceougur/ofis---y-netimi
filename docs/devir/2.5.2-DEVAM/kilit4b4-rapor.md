# KİLİT TUR 4b-4 — rapor taslağı (adım adım commit edilir)

SÜREN KOŞU: kâhin cari iki TZ + yapım aşaması yaz (08:59 UTC başladı) — scratchpad/kilit4b4/kahin-zincir.out; sonra muhasebe sürücüsü (betik/surucu.sh), hız (hiz/hiz.sh)

## 0. 2.5.1'in GERÇEK koduyla üretilmiş veride eski ↔ yeni (raporun başı)
Veri v2.5.1'in kendi koduyla (bootVersion) kuruldu: F 01.12.2026 900 (3 × 300, 01.02 / 01.03 / 01.04), 10.12 kart tahsilatı 300, 10.01.2027 bağlı iade 1 adet (kilitsiz), SONRA kilit 31.12 (2.5.1'de).
İki kopya; aynı adım bir kopyada 2.5.1, öbüründe 2.5.2 (bu tur) ile:
| Adım | 2.5.1 (eski) | 2.5.2 (yeni) |
|---|---|---|
| Kurulum sonrası (2.5.1) | kart 600 (01.02 300 ödendi · 01.04 300), bakiye 300 | — |
| Kart tahsilatı 12.01 100 → 150 düzenlenir | kart 600, kalan 150, bakiye 150 | AYNI (işaret yazılmaz — null) |
| İade Düzenle 1 → 2 adet | kart 300 (tek taksit), kalan 0, bakiye 0 | AYNI (işaret yazılmaz — null) |
Kaynak: test/kilit4b4-iade-kart-252.test.mjs ikinci describe; kanıt docs/kanit/2026-12-05/kilit4b4-kabul-yeni-*.

## 1. BM-MZ4B3-1 — kök neden: (i) MODEL ESKİ (program karar metniyle uyumlu)
Tasarım notu §0a / §0b (olay sırası ve sayılar). Özet: iki tohumda da bağlı iade kilit VARKEN yazılmış (tohum 39: #341 04.01.2027, fatura 17.12 ≤ kilit 21.12; tohum 29: #267 31.12.2026,
fatura 20.12 ≤ 21.12) → S-KS35-2 = A gereği kart KÜÇÜLMEZ (program 1.402,50 / 956,51); eski model küçültüyordu (668,30 / 478,25). #17 bu tohumlarda tetiklenmiyor.
Model güncellemesi (test/mutabakat/motor.mjs; MODEL KURALI: yalnız karar metinlerinden, kimlik + cümle yorumda AYNEN): iade yazım anında `lockKept` = kilit dolu ve asıl fatura ≤ kilit;
ownTarget bu iadeleri hedefe katmaz.
| Koşu | Sonuç |
|---|---|
| yeni model + t252-k4b3-taban (kural yok) | KIRMIZI 0/2 — BEKLENEN NEDEN (program 668,30 / 478,25 · model 1.402,50 / 956,51) |
| yeni model + yeni kod (UTC / İstanbul) | 2/2 · 2/2 GEÇTİ (ön koşul denetimi geçti, tohum DEĞİŞMEDİ) |
| yeni model + t252-k4b4-taban (4b-3 kodu) | 2/2 — motor S-K4B3-2 = B'yi bu tohumlarda AYIRT ETMEZ; B'nin dişi kalıcı kabul testinde |

## 2. S-K4B3-2 = B (server/routes/invoices.mjs, iade ↔ kart yolu; şema DEĞİŞMEZ)
İşaret `lockAwareReturn` üç durumlu: true (2.5.2, yazım anında kural içinde), false (2.5.2, kural dışı), yok (2.5.1 — S-K4B2-3 = A, Düzenle'de de yazılmaz).
Yeni iade: yazım anındaki kilit zinciriyle (bondLockOf, iadenin günü) asıl fatura ≤ L ise true. Düzenle: işaret eski belgeden taşınır. Yeniden hesap: true VE güncel kilit hâlâ kapsıyor.
Kabul testi test/kilit4b4-iade-kart-252.test.mjs (ders 59 tablosu dosyanın başında):
| Hücre | Yeni (UTC / İst.) | Taban t252-k4b4-taban (UTC / İst.) |
|---|---|---|
| #17 kilitsiz yazıldı, kilit sonra, tahsilat düzenle → kart 600 [300,300], kalan 150, bakiye 150 | GEÇTİ | KIRMIZI: kart 90000 [30000,60000] (01.03 geri geldi) |
| kilit öne çekilir (30.11 → 31.12) → 600 | GEÇTİ | KIRMIZI: aynı neden |
| iade Düzenle (kilitsiz yazılmış, kilitten sonra 1 → 2) → 300, bakiye 0 | GEÇTİ | KIRMIZI: kart 90000 [3 × 30000], bakiye 0 |
| DEĞİŞMEZ kontrol / sınır (kilit = fatura günü) / kilit geri alınır / iptal + yeniden giriş / alıştan iade / 2.5.1 fark ×2 | GEÇTİ | GEÇTİ |
Yeni kod: 10/10 iki TZ (sınır satırı eklendikten sonra; ilk koşu 9/9). Taban: 6/9 (sınır satırı eklenmeden önceki koşu).

## 3. Mutasyon (İş 4) — test/kilit-mutasyon-251.mjs (kopya `--kur`, `git worktree add --detach`)
W6–W9'un 'from' metni yeni koda uyarlandı (anlam AYNEN; testlerine kilit4b4 eklendi). Yeni: X1–X6 (program), Z1–Z3 (mutabakat modeli).
| Parça | Mutantlar | Sonuç |
|---|---|---|
| A | W6 W7 W8 W9 W10 W11 · X1 (işaret kilitsizken de true) · X2 (yazım anı yerine güncel kilit) · X3 (yeniden hesapta işaret yok sayılır) · X4 (Düzenle yeniden ölçer) · X5 (2.5.1 Düzenle'sinde işaret yazılır) · X6 (yazım anı sınırı ≤ → <) | 12 / 12 YAKALANDI |
| B | W1 W3 W4 W5 W12 W13 (4b-3 devirli Mahsup Et) | 6 / 6 YAKALANDI |
| C | Z1 (model: kural yok — BM-MZ4B3-1 öncesi) · Z2 (model: yazım anı yerine güncel kilit — karar dışı dal) | 2 / 2 YAKALANDI (mutabakat-yil-donumu 2 / 2 kırmızı) |
| C | Z3 (model sınırı ≤ → <) | YAŞIYOR — iki tohumun verisinde fatura kilit GÜNÜNDE değil (17.12 / 20.12 ↔ 21.12); programın aynı sınırı X6 + W7 ile dişli. SONRAKİ SÜRÜME (20.11 kuralı: yaşayan mutantın gösterdiği eksik test, motor iç bakımı) |
Kabul testine bu adımda 'kilit fatura GÜNÜNDE' satırı eklendi (ders 59 tablosundaki eski cümle sınırı yanlış satıra bağlıyordu — düzeltildi); X6 bu satırla yakalandı.
Kanıt: kilit4b4-mut-A.*, kilit4b4-mut-BC.*.

## 4. Devirli dosya (NASIL BOZULUR #13) — sonda, kalıcı test DEĞİL
Sonda betiği docs/kanit/2026-12-05/kilit4b4-devirli-sonda.mjs.txt (programın kendi API'si; takaslı devir K 31.12, devirsiz eşi Dönem Kilidi 31.12; sonra kart tahsilatı 04.01 100 → 150).
| Veri | Yeni (bu tur) | Taban t252-k4b4-taban |
|---|---|---|
| iadesiz | devir TAMAM; devirli = devirsiz (kart 900, bakiye 450) | — |
| iade 20.12 (≤K, kilitsiz yazıldı) | devir TAMAM; devirli = devirsiz (kart 600 [300 · 300], bakiye 150) | — |
| iade 03.01.2027 (>K, devirden ÖNCE kilitsiz yazıldı — #13) | devirsiz: kart 600, bakiye 150 (S-K4B3-2 = B). DEVİR DURDU: 'Mutabakat Testi (Yeni Yıl) — Fatura ↔ taksit kartı bağı' (invoice:plan, 1) | devirsiz: kart 900 [300 · 600] (#17). DEVİR AYNI NEDENLE DURDU |
PROGRAM BULGUSU (ÖNCEDEN VAR — tabanda da aynı; bu turun değişikliği değil; devir kodu bu turun dosya sınırı DIŞINDA → BAŞ MİMAR KARARI GEREKİYOR): K'den önce kesilmiş taksitli
faturaya K'den SONRA bağlı iade yazılmışsa takaslı devir yeni yıl dosyasının Mutabakat Testi'nde 'Fatura ↔ taksit kartı bağı' ile duruyor; kullanıcıya giden cümle "verilerinizde düzeltilecek
kayıt görünmüyor ... destek ekibine iletin" — kullanıcının kendi başına çıkış yolu YOK. Önerilen sahibi: devir yeri (D4c). #13'ün devirli sayısı (kart) bu yüzden OKUNAMADI → DENENMEYEN.
Kanıt: kilit4b4-devirli-sonda-{yeni-iadesiz,yeni-iade2012,yeni-iade0301,taban-iade0301}.txt.

## 5. Ekran (İş 10) — İstanbul, ekran görüntülerine BAKILDI
test/e2e/senaryo-kilit4b3-252.mjs'e 6. adım eklendi (kilitsiz yazılan iade; aynı veri ikinci cari). Yeni 22 / 22; taban 18 / 22 (beklenen neden: kart 900 [300 · 600], işaret true;
ekranda 01.04 taksiti 600,00, Tahsil Edilen 750,00).
- kilit4b4-ekran-yeni-kilitsiz-iade.png: Toplam 600,00 · Tahsil Edilen 450,00 (%75) · Kalan 150,00; taksitler 01.02 300 (Ödendi) · 01.04 300 (ödenen 150, kalan 150); 01.03 yok.
- kilit4b4-ekran-yeni-kilitli-iade.png: Toplam 900,00 · Tahsil Edilen 600,00 · Kalan 300,00; üç taksit 300 (01.03 iadeyle Ödendi), 01.04 kalan 300.
- kilit4b4-ekran-taban-kilitsiz-iade.png: Toplam 900,00 · 01.04 taksiti 600,00 — #17'nin ekrandaki görünümü.
Vade Takip (Tüm Açık) iki cari birlikte 450,00 (300 + 150). Görünüm: yeni denetim yok (ders 57 uygulanmaz). CI LİSTESİNE: senaryo zaten 4b-3'ten 'eklenecek' durumda — 6. adımla birlikte.

## 6. Kuru birleşim (bitiş — uçlar 05.12 ~08:50 UTC çekildi)
HEAD bc6241920 (o an) ↔ origin/claude/epic-thompson-w0lc2l 21ff7066e: ÇAKIŞMASIZ · ↔ claude/ajan-252-d4c3 d403a9002: ÇAKIŞMASIZ · ↔ claude/ajan-252-d5t2 700f74f29: ÇAKIŞMASIZ.
(Son commit'ten sonra yeniden yapılır — §son.)

## 7. Kâhin ↔ program (İş 6 + 7)
| Koşu | Sonuç |
|---|---|
| `npm run test:kahin-defter` UTC / İstanbul | 187 / 187 · 187 / 187 GEÇTİ (kilit4b4-kahin-defter-*) |
| `npm run test:kahin-cari` UTC / İstanbul | 29806 / 29806 · 29806 / 29806 GEÇTİ (kilit4b4-kahin-cari-*) |
| `--yapim-asamasi-yaz` (KAHIN_YAPIM_ASAMASI → not defteri kopyası; test/bagimsiz YAZILMADI) | çıkış 0 (kanıt aracı 'BELİRSİZ — özet satırı tanınmadı': test değil, üretim komutu); 611 kayıt (eski 611) |
YAPIM AŞAMASI FARKI (eski = depodaki liste, bayt bayt aynı): YENİ 0 · KAPANAN 0 · DEĞERİ DEĞİŞEN 0 · PAKETİ DEĞİŞEN 2 — ikisi de d64-c5c-s260-yeni-kart-siniri
(k1:cari:SA:gecikmis, k1:cari:SD:gecikmis): üretici elle konmuş 'Ç5-C' etiketini (SE2'nin geri koyduğu ana oturum etiketi, notuyla) 'Ç5-B tur 2'ye çeviriyor — bilinen üretici davranışı
(elle etiket korunmuyor; birleşik tur 6), bu turun değişikliğiyle ilgisi yok. AYRIŞTIRILMADI 0. SONUÇ: liste DEĞİŞMEZ — ana oturum birleştirirken depodaki listeyi AYNEN bırakır
(yeniden üretirse iki elle etiketi geri koyar). Fark dökümü kilit4b4-yapim-asamasi-fark.txt.

## 8. TARAMA (ders 10; `git grep` — lockKeptReturns / lockAwareOf / lockMarkOf / underLock / retarget / ownTarget / ownCard)
| Yol (server/routes/invoices.mjs) | İşareti okur / yazar | Bu turda | Koşulan |
|---|---|---|---|
| writeIssued → retarget (iade kaydı) | YAZAR: yazım anındaki kilit (underLock(bondLockNow(), …)) | DEĞİŞTİ | kabul 10/10, e2e, mutasyon X1/X2/X6, komşu k |
| writeIssued → retarget (iade Düzenle) | eski belgeden TAŞIR (true / false / yok) | DEĞİŞTİ | kabul (Düzenle hücresi), X4 / X5, 2.5.1 fark bloğu |
| ownTarget ← lockKeptAmount ← lockKeptReturns (kartın hedefi) | OKUR: işaret true VE güncel kilit kapsıyor | DEĞİŞTİ (yalnız underLock'a ayrıldı; anlam aynı) | X3, kabul 'kilit öne çekilir / geri alınır' |
| ownCard ← syncOwnCard (kart tahsilatı kaydı / düzenleme / silme, satır ~5623) | ownTarget üzerinden | dokunulmadı | kabul #17 hücresi, e2e 6. adım, komşu k |
| ownCard ← iade iptal / silme geri alma (satır ~2571) | ownTarget üzerinden | dokunulmadı | kabul 'iptal + yeniden giriş', komşu k |
| repairOwnCards (açılış onarımı; app.mjs) | işareti OKUMAZ (yalnız geri ödenen iade, decide) | dokunulmadı | komşu k (acilis-onarimi-savunma-250) |
| lib/obligation-queue.mjs ownCard (kart okuma bayrağı) | kart verisini okur, işareti okumaz | dokunulmadı | komşu k / m / d1–d4 |
| test/mutabakat/motor.mjs applyInvoice / ownTarget (model) | inv.lockKept yazım anında | DEĞİŞTİ (MODEL KURALI) | mutabakat-yil-donumu iki tohum iki TZ, Z1 / Z2 |

## 9. Muhasebe sürücüsü (İş 7; iki parça × iki TZ; taban = t252-k4b4-taban, `--program /dev/shm/kilit4b4-eski`)
| Parça | Yeni | Taban |
|---|---|---|
| p1 (s1) | 9172 / 9336 geçti, 138 başarısız, 26 atlanan | 9172 / 9336, 138 başarısız, 26 atlanan |
| p2 (s0, s2–s9, gp0, ras) | 12098 / 12538 geçti, 24 başarısız, 416 atlanan | 12098 / 12538, 24 başarısız, 416 atlanan |
Sınıflı fark satırları (betik kilit4b4-surucu-karsilastir.py.txt): taban 154 = yeni 154 (K 94 · SINIFLANMADI 44 · ÖLÇÜLEMEDİ 12 · R 2 · P 2); YALNIZ YENİDE 0, YALNIZ TABANDA 0,
başarısız test adları iki parçada da aynı. Bu turun YENİ farkı YOK → PROGRAM BULGUSU / KÂHİN ŞÜPHESİ ayrıştırması gerekmedi; mevcut farklar tabanla aynı (önceki turların / Ç5-C /
devir paketlerinin bilinen satırları — bu turun kapsamı değil). Kâhin değişmedi. Kanıt kilit4b4-surucu-*.

## 10. Hız (İş 9; temiz-100k'nın kendi /dev/shm kopyası, `flock -x` ölçüm kilidi, ABBA, her koşu hazır verinin TAZE kopyası; yük ≤ 2 — GEÇERSİZ satır YOK)
Veri: 1484 cari, 102295 cari satırı, 33602 fatura, 13992 kart (hazırlık: taslak sil + KDV mahsubu, taban kodu). Değişen yollar: iade kaydı (kilitsiz / kilitli), iade Düzenle,
kart tahsilatı düzenleme, Açık Faturalar, taksit kartı, devir ön izlemesi (+ fatura / cari kartı, kilit koyma).
| Ölçü (ms; tur medyanı) | Ölçüm 1 taban / yeni / oran | Ölçüm 2 taban / yeni / oran (havuz) |
|---|---|---|
| devir ön izleme | 14671 / 16356 / 1,11 | 16524 / 15059 / 0,91 |
| kilitsiz Açık Faturalar | 1152 / 1167 / 1,01 | 1117 / 1113 / 1,00 (0,99) |
| kilitsiz taksit kartı | 2,2 / 2,1 / 0,93 | 2,3 / 1,8 / 0,76 |
| kilitsiz YAZIM bağlı iade (işaret false) | 185 / 189 / 1,02 | 175 / 161 / 0,92 (0,94) |
| kilitli Açık Faturalar | 418 / 530 / 1,27 (yeni 2'de tek sıçrama 596; yeni 3 464) | 509 / 474 / 0,93 (1,10) |
| kilitli taksit kartı | 1,8 / 1,9 / 1,09 | 1,9 / 2,2 / 1,16 (0,95) |
| kilitli YAZIM bağlı iade (işaret true) | 161 / 189 / 1,17 | 195 / 188 / 0,96 (0,99) |
| kilitli YAZIM iade Düzenle | 195 / 212 / 1,09 | 229 / 241 / 1,05 (1,09) |
| kilitli YAZIM kart tahsilatı düzenle | 765 / 776 / 1,01 | 859 / 829 / 0,97 (0,91) |
| açılış (bu turun koduyla ilgisiz) | 17094 / 18576 / 1,09 | 18097 / 19022 / 1,05 |
OKUMA: Ölçüm 1'de yeni kod diskteki çalışma ağacından, taban /dev/shm'den koşuyordu — bu turun koduna dokunmayan açılış (1,09) ve ön izleme (1,11) de 'yavaş' çıktı → yer farkı
şüphesi. Ölçüm 2'de yeni de /dev/shm'de (git archive HEAD — server, client, vendor, tools, bulut, test/helpers.mjs; server bayt bayt aynı denetlendi), 5 tur: ölçüm 1'in 1,17 / 1,27'si
tekrar ETMEDİ (0,96 / 0,93). İade Düzenle iki ölçümde 1,09 / 1,05 — bu yolda kod 4b-3 ile aynı işi yapar (işaret eski belgeden taşınır; yeni sorgu yok, yalnız bir JSON ayrıştırma);
tur yayılımı ±%20 (ölçüm 2'de yeni 270 / 210). Yeni iadede eklenen iş: bondLockNow + iki birincil anahtarlı SELECT (işlem içinde lockResolver önbelleksiz — audit_events'ten birkaç kilit
satırı). SONUÇ: ölçülebilir kötüleşme YOK (gürültü içinde); kötüleşen yol yok.
Not: ilk ölçüm 2 denemesi (8 koşu, yeni kopyası tam çalışma ağacı 1,3 GB) çekirdeğin bellek yetersizliğiyle ilk iki koşuda öldürüldü (çıkış 137) → durduruldu, kendi /dev/shm
klasörlerim silindi, ince kopya + 4 koşuyla yinelendi (kilit4b4-hiz-2.txt bu yinelemedir). Kanıt: kilit4b4-hiz-1*.{txt,md}, kilit4b4-hiz-2*.{txt,md}, betikler *.txt.
