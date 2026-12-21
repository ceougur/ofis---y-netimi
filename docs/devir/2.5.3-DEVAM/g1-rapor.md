ANA YANIT HAZIR: ed692edd4 (14:20 UTC) — madde 1, 2, 6, 7: kod 8ab3fbd15 + 85ef7a3d0, ekran senaryosu 32822a2dd, kanıt ed692edd4

# G1 — Kart görünümü (2.5.3) — rapor TASLAĞI

Taban: t253-g1-taban = 0f07fcb3d (doğrulandı: `git log --oneline -1` → 0f07fcb3d "2.5.3 P1f birleşim adayı"). Yedek dalı: claude/ajan-253-g1.
Ortam (başlangıç): yük 2,31 / 4 çekirdek, bellek boş 10 GB, disk boş 35 GB.

## 1. Geçerlilik tablosu (tabanda, kod yazmadan yeniden üretildi)

| Madde | Tabanda hâlâ var mı | Nasıl üretildi (veri adımları · okunan alan · sayı) |
|---|---|---|
| 1 — B 212 (3) (a) BM-KALEM-KALAN | VAR | Betik /root/destek-ortam/g1/repro/m1.mjs (programın API'si): F2 500 (20.09); 05.10 F2'ye bağlı POS 500; kilit 31.10; 05.11 Banka › POS İşlemleri › İade 100. 10.11'de cari kartı `GET /accounts/:id` → iade satırı `remaining` ALAN YOK (dueDate '', expectedDate '' — alan var, boş); Tahsilat Takvimi `GET /dues` `account|<iade>` 100,00 (Tahsil Edilecek Borç, vade 05.11, gecikmiş); Vade Takip 100,00. 08.11 bağsız 40 → takvim 60,00, kart yine alan yok; bağsız 100 → takvimde kalem yok, kart alan yok. d94 sırası (kilit 31.10 → 03.10 → 31.10) → takvim 100,00, alan yok. Bakiye 100, Gecikmiş 100. |
| 2 — B 212 (3) (b) 'En çok null Adet' | VAR | Ekran (senaryo-g1-kart-253, tabanda): Satıştan İade formu açılınca boş satırda "· En çok null Adet · 0 yazılırsa iade edilmez" (görüntü ekran-once/02). Kaynak: `blankLine` `left: null` → `String(null)`. |
| 3 — B 212 (3) (c) '(kalan)' eki | (aşağıda — kalan maddeler) | |
| 4 — B 203 S-K4B3-1 = C | VAR (gösterim) | Betik /root/destek-ortam/g1/repro/m456.mjs: F 01.12.2026 900 (3 × 300; kendi kartı 01.02/01.03/01.04.2027); 10.12 kart tahsilatı 300; kilit 31.12; 10.01.2027 F'ye bağlı iade. İade 600 (2 adet): kart veri tabanında 900 (üç taksit 300 — P1 ailesi kartı KÜÇÜLTMEZ), kart penceresi Toplam 900 · `paid` (Tahsil Edilen) 900 · `remaining` 0 · `returned` (İade ile Kapanan) 0; üç taksit 'paid' (paid 300, returned 0); Hareketler yalnız 10.12 tahsilatı. Ayrıntı kalan maddelerde. |
| 5 — B 262 BM-UD4586E-B2 | VAR | Aynı betik, iade 600: cari kartı taksit özeti `remaining` 0, `ownRemaining` 600; istemcinin Tahsilat seçicisi `ownRemaining ?? remaining` → kartı öneriyor; `POST /plans/:id/entries` 600 → 409 plan-paid "Bu kart ödendi (kalan 0,00 TL)…". Ayrıntı kalan maddelerde. |
| 6 — B 258 BM-DKUD4586-R B2 | VAR | Aynı betik, iade 600: iade belgesinin `GET /invoices/:id` `closers` = 2 satır {id '', label '', amount 300, mode linked} (toplam 600); asıl faturanın `closers` doğru adlı. Ekranda iade belgesinin Kapatanlar'ı çizilmiyor (`closersHtml`: iade → ""). |
| 7 — B 179 bağ notu | VAR | test/fixtures/kilit3-zincir.mjs (kâhin d75 adımları; kilit 31.12, bugün 15.01.2027) — Selim: SKF 900, Mevcut Borç kartı 600, 10.12 bağsız 300, kilit, SKF2 300, 10.01 tahsilat 300 SKF'ye bağlı → `lockCut` 300; SKF açığı 600 (kartta) — fatura KAPANMAMIŞ; not: "…bağlı olduğu fatura kilitli dönemde kapandığı için…" (cari kartı ve fatura penceresi). |

## 2. Değişen gözlenebilir davranış (önce → sonra)

1. Cari kartı › Hareketler (madde 1): ayrı POS İadesi kalemi (örnek: kilit 31.10, 05.11 iade 100) satırının altında not YOKTU → "Kalan ₺100,00"; bağsız 40 sonrası "Kalan ₺60,00"; kapanınca "Kapandı". API `GET /api/workspace/accounts/:id` → `entries[].remaining` (TL) bu satırda ALAN YOK → 100 / 60 / 0. Kilitsiz dosyada (iade asıl tahsilattan düşer) DEĞİŞMEZ (alan yok, not yok). Vade / Beklenen Ödeme alanları '' (AYNEN). Not, vadeli Borç Yaz notuyla aynı öğe ve sınıf (`small.hof-acc-due`; hesaplanmış stil aynı: DM Sans 11px 400 rgb(102,120,111)).
2. Fatura › Satıştan İade formu (madde 2): asıl fatura seçilmeden boş satırda "· En çok null Adet · 0 yazılırsa iade edilmez" → "· 0 yazılırsa iade edilmez"; asıl fatura seçilince "… · En çok 1 Adet · 0 yazılırsa iade edilmez" AYNEN.
3. API iade belgesi `GET /api/workspace/invoices/:id` `closers` (madde 6): taksit satırları {id '', label ''} → {id `plan:<kart>:<taksit>`, label "Taksit Kartı · 2. taksit", note kartın adı}; tutar, gün, mod, toplam AYNEN. Ekranda değişiklik yok (iade belgesinin Kapatanlar'ı çizilmez).
4. Bağ notu (madde 7): faturanın yalnız kart dışı kısmı kilitli dönemde kapanmışsa (Selim) cari kartı: "Bu tahsilatın ₺300,00 tutarındaki kısmı, bağlı olduğu fatura kilitli dönemde…" → "…bağlı olduğu faturanın kart dışı kısmı kilitli dönemde kapandığı için vadesi en önce gelen açık borca gitti."; fatura penceresi: "…bu faturaya bağlıydı; fatura kilitli dönemde…" → "…bu faturaya bağlıydı; faturanın kart dışı kısmı kilitli dönemde…". Faturanın tamamı kapanmışsa (Tülin, Ferda) AYNEN. API: `entries[].lockCutRest: true` (cari kartı) ve `lockCutRest: true` (fatura) — yalnız o durumda.

## 3. Değişen dosyalar (ana yanıt)
- server/routes/accounts.mjs — `posRefundRemaining` (madde 1), bağ notu verisi `lockCutRest` (madde 7); içe aktarım: `withPosRefunds`, `createObligationInput` (yalnız okuma).
- server/routes/invoices.mjs — `returnInstallmentClosers` (madde 6; yalnız fatura penceresi detayı), `lockCutRestOf` (madde 7).
- client/assets/hof-accounts.js — satır notu (madde 1), bağ notu cümlesi (madde 7).
- client/assets/hof-invoices.js — iade formu 'En çok' (madde 2), fatura penceresi bağ notu (madde 7).
- Yeni testler: test/g1-pos-iade-kalan-253.test.mjs (7), test/g1-kart-notlari-253.test.mjs (3), test/e2e/senaryo-g1-kart-253.mjs (16 denetim).

## 4. Tasarım notları (madde 1, 6, 7)
- Madde 1 — tek kaynak: değer cari kartının ZATEN kurduğu kuyruğun (`tyk`, routes/invoices.mjs obligationsFor) açık kalemlerinden (`tyk.items`, satır kimliği = iade satırı) — Tahsilat Takvimi / Vade Takip'in okuduğu kalemlerle aynı kural (routes/accounts.mjs openDueItems → `allObligations().items`). İkinci kuyruk YOK. Kalem açık kalemlerde yoksa iki ihtimal: kalem kapanmış (→ 0, 'Kapandı') ya da iade asıl tahsilattan düşmüş (S-SUR-1 = B; kalem değil → alan yok). Ayrım kuyruğun KENDİ girdi kuralıyla: `withPosRefunds(withExtras(...))` — yalnız bu carinin kartı açılırken ve yalnız açık kalemlerde bulunmayan POS iadesi varsa (ders 47: tek cari, yalnız gerekince). POS iadesi satırı sınıfı = lib/obligation-input.mjs posRefundsOf'un satır süzgeci (Ödeme, Kredi Kartı, finRef = POS terminali, elle, fatura / iade bağı yok); kaynaksız 'Eski Satış' POS iadesi de kuyrukta her zaman ayrı kalem olduğundan aynı notu alır (BAŞ MİMAR YORUMU — aşağıda).
- Madde 6 — "doldur" seçildi (silme değil): satırlar "bu iade şu taksiti kapattı" anlamında; silmek API'deki Kapatanlar toplamını değiştirirdi (görev: toplam AYNEN). Doldurma kuyruğun aynı sonucundan (`tyk.installments` → taksit başına `byNote[<iade>]`, P1'in yazdığı alan); boş satırların toplamı taksit paylarının toplamına kuruşu kuruşuna eşit değilse ya da günleri farklıysa satırlar AYNEN bırakılır. Yalnız fatura penceresi (detay) — liste satırlarındaki `closers` (ekranda yazılmaz) dokunulmadı (numberedClosers ile aynı sınır).
- Madde 7 — kural: kesim var + faturanın kuyruktaki açığı > 0 + kart payı (kendi taksit kartı `planId` ya da Mevcut Borç kartının içine aldığı kısım `covered` > 0) → "faturanın kart dışı kısmı". Kilitli dönemde kapanmış kalem sonradan açılmaz (karar (3)) → kesim varken açık kalan tek yer kart. İki ekran aynı kural (accounts.mjs `restOf` ↔ invoices.mjs `lockCutRestOf`); veri sunucudan, istemcide tahmin yok.

## 5. Testler — eski kodda kırmızı NEDENİ, yeni kodda yeşil (iki TZ)
| Test | Taban (0f07fcb3d, ayrı kopya /root/destek-ortam/g1/eski-taban) | Yeni (UTC / İstanbul) |
|---|---|---|
| g1-pos-iade-kalan-253 (7) | 1/7 geçti — 6 kırmızı: `remaining` "alan yok" (beklenen 10000 / 6000 / 0); kilitsiz gerileme satırı tabanda da yeşil (beklenen) | 7/7 · 7/7 |
| g1-kart-notlari-253 (3) | 0/3 — madde 6: "adı / kimliği boş satır yok: expected 0 actual 2" (iade 600), iade 300'de boş kimlikli satır; madde 7: Selim `lockCutRest` "alan yok" (beklenen true) | 3/3 · 3/3 |
| e2e senaryo-g1-kart-253 (16) | 9/15 — 6 kırmızı: POS satırında not yok (×2), 'En çok null Adet' (×2), Selim cari kartı ve fatura penceresi "bağlı olduğu fatura" | 16/16 · 16/16 |
| kaynak tarayıcılar (ders 58: lisans-izolasyonu, platform-taşınabilirlik, yazım-düzeni, ci-kapi-listesi, kanit-araci) | — | 78/78 (e2e commit'ten sonra yeniden) |
Kanıt: docs/kanit/2026-12-21/g1-ana/ (kanit.mjs kayıtları g1-yeni-UTC, g1-yeni-Europe-Istanbul, g1-eski-Europe-Istanbul, g1-e2e-yeni-UTC, g1-e2e-yeni-Europe-Istanbul, g1-e2e-eski-Europe-Istanbul, g1-kaynak-tarayicilar-2; ham eski-*.txt).

## 6. Mutant tablosu (madde 1)
| Mutant | Değişiklik | Sonuç |
|---|---|---|
| m1-tutar | `remaining` = kalemin tutarı | YAKALANDI (2 kırmızı: kısmen 100 ≠ 60, kapanmış 100 ≠ 0) |
| m2-acik-borc-toplami | `remaining` = carinin açık alacak kalemleri toplamı (bakiye benzeri) | YAKALANDI (1 kırmızı: ikinci veri — F3 300 ile 360 ≠ 60; ders 59) |
| m3-dusen-iadeye-kapandi | açık kalemde yoksa her zaman 0 (düşen iadeyi ayırmadan) | YAKALANDI (kilitsiz gerileme satırı: 0 ≠ "alan yok") |
| m4-istemci-not-yok | istemci POS satırına not yazmıyor | YAKALANDI (e2e: "(not yok)" ×2) |
Ham çıktılar: docs/kanit/2026-12-21/g1-ana/mutant-*.txt.

## 7. DERS 59 TABLOSU
| Test | Beklenen sayı | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| pos-iade-kalan: kısmen (bağsız 40) | Kalan 60 | kalem tutarı (100), takvimden ayrı kaynak (eşitlik denetimi) | bakiye (60 = 60) → ikinci veri |
| pos-iade-kalan: kısmen + F3 300 | Kalan 60, bakiye 360 | bakiye / açık borç toplamı yazan kod (360) | — |
| pos-iade-kalan: kapanmış | 0 ('Kapandı') | tutar (100), alanı vermeyen kod | — |
| pos-iade-kalan: kilitsiz | alan yok, F2 açık 100 | düşen iadeye de 'Kapandı' yazan kod | — |
| d94 / k41-07 | 100 (kâhin kaydı) | kilit geri/ileri sırasında kalemi kaybeden kod | — |
| kart-notlari: iade 600 | 2. ve 3. taksit, 300 + 300, toplam 600 | boş satırı silen (toplam 0), sırayla 1./2. numaralayan | — |
| kart-notlari: Selim / Tülin / Ferda | true / yok / yok | her kesimde 'kart dışı' diyen, hiç demeyen, yalnız kendi kartını sayan | kendi taksit kartlı (planId) sınıf — veride yok (DENENMEYEN) |
| e2e: iade formu | 'null' yok, 'En çok' yok; seçilince 'En çok 1 Adet' | iletiyi tümden silen kod (seçilince denetimi) | — |

## 8. KOMŞU LİSTESİ (ana oturum koşar — ders 10 / 60)
Komut: `git grep -l -E "lockCut|data-lock-cut|closers|data-entry-due|En çok" -- test | grep -v '^test/bagimsiz/'` (44 dosya) + `git grep -l -E "posRefund|kta2-kc37|S-KD3-1" -- test`.
Öne çıkanlar: test/kilit2-bag-izi-251.test.mjs, test/e2e/senaryo-kilit2-bag-izi-251.mjs, test/e2e/senaryo-kilit3-takvim-252.mjs (Selim notu — beklenen metin DEĞİŞİR: `/^Bu tahsilatın ₺300,00 tutarındaki kısmı, bağlı olduğu fatura kilitli…/` → bu senaryo YENİ kodda KIRMIZI olur; beklentisi madde 7'nin karar metnine göre güncellenmeli — aşağıda BAŞ MİMAR KARARI GEREKİYOR), test/kilit3-zincir-252.test.mjs, test/kta2-kc37-pos-iade-252.test.mjs, test/kilit-s-kd3-1-251.test.mjs, test/kilit2-s-sur-1-251.test.mjs, test/cari-vade-245.test.mjs, test/e2e/senaryo-cari-vade-245.mjs, test/fatura-durum-222.test.mjs, test/iade-kapama-k1.test.mjs, test/e2e/senaryo-kilit4b3-252.mjs, test/e2e/senaryo-ktaiade-iade-devir-252.mjs; kâhin: `npm run test:kahin-cari` (d94 / k41-07 'k1:hareket:i2:kalan' — program artık 10000; BILINEN'deki BM-KALEM-KALAN kayıtları (d77 / d83 / d84 / d85) KAPANMALI — yapım listesi farkı dökülür), `npm run test:kahin-defter`; para çekirdeği komşusu değil (kuyruk / dağıtım değişmedi) ama ders 60 gereği mutabakat / güvenilirlik ana oturumun kararına.

(Taslak — kalan maddeler 5, 4, 3 sürüyor.)
