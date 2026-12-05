# KİLİT TUR 4b-4 — rapor taslağı (adım adım commit edilir)

SÜREN KOŞU: mutasyon parça A (W6–W11 + X1–X6) — /dev/shm/kilit4b4-mutA (kopya `--kur`), çıktı scratchpad/kilit4b4/kanit2/kilit4b4-mut-A.*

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
