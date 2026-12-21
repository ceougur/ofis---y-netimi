ANA YANIT HAZIR: ed692edd4 (14:20 UTC) — madde 1, 2, 6, 7: kod 8ab3fbd15 + 85ef7a3d0, ekran senaryosu 32822a2dd, kanıt ed692edd4

# G1 — Kart görünümü (2.5.3) — rapor (yedi madde bitti)

Taban: t253-g1-taban = 0f07fcb3d (doğrulandı: `git log --oneline -1` → 0f07fcb3d "2.5.3 P1f birleşim adayı"). Yedek dalı: claude/ajan-253-g1.
Ortam (başlangıç): yük 2,31 / 4 çekirdek, bellek boş 10 GB, disk boş 35 GB.

## 1. Geçerlilik tablosu (tabanda, kod yazmadan yeniden üretildi)

| Madde | Tabanda hâlâ var mı | Nasıl üretildi (veri adımları · okunan alan · sayı) |
|---|---|---|
| 1 — B 212 (3) (a) BM-KALEM-KALAN | VAR | Betik /root/destek-ortam/g1/repro/m1.mjs (programın API'si): F2 500 (20.09); 05.10 F2'ye bağlı POS 500; kilit 31.10; 05.11 Banka › POS İşlemleri › İade 100. 10.11'de cari kartı `GET /accounts/:id` → iade satırı `remaining` ALAN YOK (dueDate '', expectedDate '' — alan var, boş); Tahsilat Takvimi `GET /dues` `account|<iade>` 100,00 (Tahsil Edilecek Borç, vade 05.11, gecikmiş); Vade Takip 100,00. 08.11 bağsız 40 → takvim 60,00, kart yine alan yok; bağsız 100 → takvimde kalem yok, kart alan yok. d94 sırası (kilit 31.10 → 03.10 → 31.10) → takvim 100,00, alan yok. Bakiye 100, Gecikmiş 100. |
| 2 — B 212 (3) (b) 'En çok null Adet' | VAR | Ekran (senaryo-g1-kart-253, tabanda): Satıştan İade formu açılınca boş satırda "· En çok null Adet · 0 yazılırsa iade edilmez" (görüntü ekran-once/02). Kaynak: `blankLine` `left: null` → `String(null)`. |
| 3 — B 212 (3) (c) '(kalan)' eki | VAR | test/g1-kalan-eki-253 tabanın ayrı kopyasında (veri programın API'sinden + programın kendi devri, K 31.12.2026, bugün 05.01.2027): A satış 1.200 (K'den önce 500 peşin) · B satış 900 (ödenmemiş) · C alış 800 (300 peşin). Devirsiz: Nakit Akış / Vade Takip 'Satış faturası FIS…0001 (kalan)' 700 · '…0002' 900 · 'Alış faturası TED…0091 (kalan)' 500; takvim partial kalan / tam / kalan. Devirli (taban): A ve C EKSİZ ('Satış faturası FIS2026000000001'), takvim partial tam / tam / tam; yetkisiz gözde de eksiz. Tutar / gün / yön aynı. |
| 4 — B 203 S-K4B3-1 = C | VAR (gösterim) | Betik /root/destek-ortam/g1/repro/m456.mjs: F 01.12.2026 900 (3 × 300; kendi kartı 01.02/01.03/01.04.2027); 10.12 kart tahsilatı 300; kilit 31.12; 10.01.2027 F'ye bağlı iade. P1'in TABAN SAYILARI — iade 300 (1 adet): kart DB 900 [300,300,300]; kart penceresi `paid` 600 · `remaining` 300 · `returned` 0 · `ownPaid` 300 · `ownRemaining` 300; taksitler (1: 300 paid) (2: 300 paid) (3: 0 open); Hareketler yalnız 10.12 300; cari özeti [Toplam 900, Tahsil 600, Kalan 300]; bakiye 300. İade 600 (2 adet): kart DB 900 (P1 ailesi kartı KÜÇÜLTMEZ); pencere `paid` 900 · `remaining` 0 · `returned` 0 · `ownPaid` 300; üç taksit 'paid'; Hareketler yalnız 10.12; bakiye 0. 'İade ile Kapandı' rozeti / iade satırı YOK. |
| 5 — B 262 BM-UD4586E-B2 | VAR | Aynı betik, iade 600: cari kartı taksit özeti `remaining` 0, `ownRemaining` 600; istemcinin Tahsilat seçicisi `ownRemaining ?? remaining` → kartı öneriyor; `POST /plans/:id/entries` 600 → 409 plan-paid "Bu kart ödendi (kalan 0,00 TL)…". Ayrıntı kalan maddelerde. |
| 6 — B 258 BM-DKUD4586-R B2 | VAR | Aynı betik, iade 600: iade belgesinin `GET /invoices/:id` `closers` = 2 satır {id '', label '', amount 300, mode linked} (toplam 600); asıl faturanın `closers` doğru adlı. Ekranda iade belgesinin Kapatanlar'ı çizilmiyor (`closersHtml`: iade → ""). |
| 7 — B 179 bağ notu | VAR | test/fixtures/kilit3-zincir.mjs (kâhin d75 adımları; kilit 31.12, bugün 15.01.2027) — Selim: SKF 900, Mevcut Borç kartı 600, 10.12 bağsız 300, kilit, SKF2 300, 10.01 tahsilat 300 SKF'ye bağlı → `lockCut` 300; SKF açığı 600 (kartta) — fatura KAPANMAMIŞ; not: "…bağlı olduğu fatura kilitli dönemde kapandığı için…" (cari kartı ve fatura penceresi). |

## 2. Değişen gözlenebilir davranış (önce → sonra)

1. Cari kartı › Hareketler (madde 1): ayrı POS İadesi kalemi (örnek: kilit 31.10, 05.11 iade 100) satırının altında not YOKTU → "Kalan ₺100,00"; bağsız 40 sonrası "Kalan ₺60,00"; kapanınca "Kapandı". API `GET /api/workspace/accounts/:id` → `entries[].remaining` (TL) bu satırda ALAN YOK → 100 / 60 / 0. Kilitsiz dosyada (iade asıl tahsilattan düşer) DEĞİŞMEZ (alan yok, not yok). Vade / Beklenen Ödeme alanları '' (AYNEN). Not, vadeli Borç Yaz notuyla aynı öğe ve sınıf (`small.hof-acc-due`; hesaplanmış stil aynı: DM Sans 11px 400 rgb(102,120,111)).
2. Fatura › Satıştan İade formu (madde 2): asıl fatura seçilmeden boş satırda "· En çok null Adet · 0 yazılırsa iade edilmez" → "· 0 yazılırsa iade edilmez"; asıl fatura seçilince "… · En çok 1 Adet · 0 yazılırsa iade edilmez" AYNEN.
3. API iade belgesi `GET /api/workspace/invoices/:id` `closers` (madde 6): taksit satırları {id '', label ''} → {id `plan:<kart>:<taksit>`, label "Taksit Kartı · 2. taksit", note kartın adı}; tutar, gün, mod, toplam AYNEN. Ekranda değişiklik yok (iade belgesinin Kapatanlar'ı çizilmez).
4. Bağ notu (madde 7): faturanın yalnız kart dışı kısmı kilitli dönemde kapanmışsa (Selim) cari kartı: "Bu tahsilatın ₺300,00 tutarındaki kısmı, bağlı olduğu fatura kilitli dönemde…" → "…bağlı olduğu faturanın kart dışı kısmı kilitli dönemde kapandığı için vadesi en önce gelen açık borca gitti."; fatura penceresi: "…bu faturaya bağlıydı; fatura kilitli dönemde…" → "…bu faturaya bağlıydı; faturanın kart dışı kısmı kilitli dönemde…". Faturanın tamamı kapanmışsa (Tülin, Ferda) AYNEN. API: `entries[].lockCutRest: true` (cari kartı) ve `lockCutRest: true` (fatura) — yalnız o durumda.

## 3. Değişen dosyalar (ana yanıt; madde 5 / 4 / 3 için § 9–11)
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

## 9. Madde 5 — B 262: Tahsilat seçicisi kalanı sunucunun sınırıyla aynı hesaptan (commit 550a061ef; madde 4'ten sonra test beklentisi 1e7a069b9'da)

Önce → sonra (cari kartı › + Tahsilat):
- Kendi kartı, kilitten sonra iade 600 (kart 900, 10.12'de 300 tahsil): seçici kartı "Kalan ₺600,00" diye ÖNERİYORDU (`ownRemaining`); 600 yazınca 409 plan-paid "Bu kart ödendi (kalan 0,00 TL)". SONRA: kart seçicide yok, düz Tahsilat formu açılır (`collectLeft` 0). Ekran: docs/kanit/2026-12-21/g1-m345/ekran-once/08-tahsilat-iade-600-secici-kalan-0.png → ekran-sonra/08-tahsilat-sinir-0-dogrudan-form.png.
- İade 300: seçici 300 (değişmedi; aynı sayı artık sunucunun sınırından). Ekran: ekran-sonra/09-tahsilat-sinir-300-secici.png.
- Mevcut Borç kartı (kapsayan), kilitli iade 300: seçici 900 → 600 (sunucunun sınırı; 600,01 → 409); + bağsız 100: 500.
- API: `GET /api/workspace/accounts/:id` → `plans[].totals.collectLeft` (TL) YALNIZ etkin karta ve yalnız sınırın kartın kendi kalanından ayrılabildiği iki sınıfta (kendi kartlı faturasızlar hariç: kapsayan kart; kilit sonrası iadenin kesim kaydı olan kart). Öbür kartlarda alan YOK (seçici bugünkü `ownRemaining ?? remaining`).
- 409 kuralı DEĞİŞMEDİ: `assertRoom`'un gövdesi `roomOf`'a TAŞINDI (aynı satırlar), sınır ve seçici aynı fonksiyondan okur.

Dosyalar: server/routes/plans.mjs (`roomOf`, `collectRoom` dışa), server/routes/accounts.mjs (detail: `collectLeft`), client/assets/hof-accounts.js (seçici süzgeci), test/g1-tahsilat-siniri-253.test.mjs (6), e2e senaryo-g1-kart-253 (madde 5 adımı).

planOwnRemaining ↔ planRemaining (görev istedi): ikisi de Cari Listesi satırının alanı (routes/accounts.mjs list). `planRemaining` = GÖSTERİLEN (kuyruk) Kalan — kart penceresinin Kalan'ı ve listenin 'Taksitten Kalan' sütunu (S129). `planOwnRemaining` = kartın KENDİ kalanı: kilitten sonra iadenin payını tutan kartta (P1 B 259) Toplam − tutulan iade payı − kartın kendi tahsilatı (routes/plans.mjs heldOwnRemaining — K8'in kendi kartı sınırıyla aynı), öbür kartlarda Toplam − Ödenen. Kapsayan Mevcut Borç kartının kilitli iade sınıfında K8 sınırı GÖRÜNEN Kalan'dır (coverKeptLeft) ve `planOwnRemaining` bunu UYGULAMAZ — bu sınıfta liste alanı ve kart penceresinin formu sınırdan ayrılır (aşağıda BAŞ MİMAR KARARI GEREKİYOR (a)). Ekranda `planOwnRemaining` okuyan istemci kodu yok (`grep -rn planOwnRemaining client/assets` → boş); yalnız API. Seçici artık bunların hiçbirini değil, sınırın kendisini (`collectLeft`) okur.

Testler: g1-tahsilat-siniri-253 6/6 UTC + İstanbul (g1-m5-yeni-*; madde 4 sonrası g1-m45-yeniden-UTC ve g1-m5-yeniden (ortamın varsayılan TZ'si, UTC) 11/11 madde 4 testiyle birlikte). Taban kopyası 0/6 — NEDEN: `collectLeft` "alan yok" (6) ve seçicinin okuduğu 600 ≠ sunucunun 0 (eski-g1-m5.txt). e2e taban: madde 5 adımı kırmızı ("seçici açıldı, Kalan ₺0,00" — eski-g1-e2e-m5.txt, 7 kırmızı: madde 1/2/7 + madde 5).

| Mutant | Değişiklik | Sonuç |
|---|---|---|
| m5a-kendi-kalan | `collectLeft` = kartın kendi kalanı (held payı yok) | YAKALANDI (5 kırmızı) |
| m5b-gosterilen-kalan | `collectLeft` = gösterilen Kalan | YAKALANDI (1: B2 300 ≠ 200) |
| m5c-gorunen-kalan-yok | kapsayan kartta coverKeptLeft uygulanmaz | YAKALANDI (2: C / D) |
| m5d-kept-kume-yok | kesim kayıtlı kendi kartı kümesi boş | YAKALANDI (3) |

DERS 59 (madde 5):
| Durum | Beklenen | Ayırt ettiği yanlış yol | Ayırt edemediği |
|---|---|---|---|
| A iade 600 | collectLeft 0, 0,01 → 409 plan-paid, gösterilen [900, 900 (= 300 tahsil + 600 iade), 0] | kendi kalanı (600), gösterilen sayıları değiştiren | — |
| B iade 300 | 300 = pencerenin ownRemaining'i; 300 kabul, 300,01 → 409 plan-overpay | — | gösterilen Kalan (300 = 300) → B2 |
| B2 + bağsız 100 | 300 (gösterilen 200) | gösterilen Kalan yazan (200) | — |
| C kapsayan iade 300 / D + bağsız 100 | 600 / 500 | kendi kalanı (900), coverKeptLeft'siz | — |
| E iadesiz kendi kartı / kapsayan | alan yok (seçici 600) / 900 | her karta alan yazan | — |

## 10. Madde 4 — B 203, S-K4B3-1 = C: kilit sonrası iadenin payı ayrı görünür (commit 1e7a069b9)

Sınıf: kilitli dönemden kendi taksit kartlı faturaya kilitten SONRA yazılan iade (P1'in kesim kaydı: iadenin `heldCutItems[<kart>]` ya da kartın faturasına bağlı iade); kapsayan kartın kept sınıfı (`keptCovers` — kuyruk zaten 'İade ile Kapanan'a yazıyor) HARİÇ. Kuyruğun bu sınıfta iadenin kapattığı taksit payını 'collected'da tuttuğu yer yalnız görünümde ayrılır (`byNote[<iade>]` → returned).

Önce → sonra (veri: F 01.12.2026 900 = 3 × 300, kendi kartı; 10.12 kart tahsilatı 300; kilit 31.12; 10.01.2027 iade):
| | Taban | Sonra |
|---|---|---|
| İade 300 — kart penceresi Tahsil Edilen / İade ile Kapanan / Kalan | 600 / 0 / 300 | 300 / 300 / 300 |
| İade 300 — taksitler | 1 Ödendi, 2 Ödendi (ödenen 300), 3 Bekliyor | 1 Ödendi, 2 'İade ile Kapandı' (ödenen 0, iade 300), 3 Bekliyor |
| İade 300 — Hareketler | yalnız 10.12 Tahsilat 300 | + "10.01.2027 İade ile Kapandı · 2. taksit IAD… · İade ile kapanan ₺300,00 · tahsilat değildir, Kasa'ya girmez" |
| İade 300 — KPI metni | "₺600,00 Tahsil Edilen · %67" | "₺300,00 Tahsil Edilen · %33 · iade / değersiz ile kapanan ₺300,00" (mevcut metin; ayrı kutu YOK — aşağıda BAŞ MİMAR (c)) |
| İade 600 | 900 / 0 / 0; üç taksit Ödendi | 300 / 600 / 0; 2. ve 3. 'İade ile Kapandı'; iki iade satırı |
| 450 tahsil + iade 300 | 750 / 0 / 150 | 450 / 300 / 150; 2. taksit Ödendi (150 tahsil + 150 iade — KISMEN iadeyle kapanan taksit 'İade ile Kapandı' ALMAZ), satırlar 2:150, 3:150 |
| bağsız 100 + iade 300 | 700 / 0 / 200 | 400 / 300 / 200 |
| Kilitsiz dosya (gerileme) | — | DEĞİŞMEZ (rozet yok, iade satırı yok) |
| Kalan, Gecikmiş, bakiye, kartın veri tabanı (900), kendi kalanı / ödeneni | — | AYNEN (her durumda eski = yeni denetlendi) |
Cari kartının taksit özeti (kart penceresiyle aynı görünüm) da aynı ayrımı gösterir (Tahsil 300, İade 300, Kalan 300); Cari Listesi'nin 'Taksitten Kalan'ı AYNEN. Devirli dosyada (kartın `invoice_id`'si boş — fatura arşivde) aynı ayrım kesim kaydından (`heldCutItems`) bulunur: test/p1-devirli-253 'ayrım' denetimi devirli = devirsiz [paid, returned, returnRows].

Ekran: önce docs/kanit/2026-12-21/g1-m345/ekran-once/10-kart-penceresi-iade-300-tahsil-edilen-600.png (Tahsil Edilen ₺600,00 %67, 2. taksit Ödendi, Hareketler 1) → sonra ekran-sonra/10-kart-penceresi-iade-ile-kapandi.png (₺300,00 %33 · iade / değersiz ile kapanan ₺300,00, 2. taksit 'İade ile Kapandı', iade satırı). Hesaplanmış stil (ders 57): iade satırının başlığı tahsilat satırının başlığıyla, rozet 'Ödendi' rozetiyle aynı (e2e denetimi).

Dosyalar: server/routes/plans.mjs (withQueue: `heldNotesOf`, `notedRow`, `notedMap`, `returnRowsOf`; taksit `returnClosed`, kart `returnRows`), client/assets/hof-plans.js (rozet, Hareketler'de iade satırı), test/g1-iade-kapanan-253.test.mjs (5), e2e madde 4 adımı. Komşu testlerin OKUMASI (beklenen sayılar AYNEN): p1-devirli-253 (+ ayrım denetimi), p1c-b259-devirli-253, ud4586b/c/d/e-*-252, kilit4b3-iade-kart-252 — kapananı 'Tahsil Edilen + İade ile Kapanan' diye okur (aşağıda BAŞ MİMAR (b)); g1-tahsilat-siniri-253 A: gösterilen [900, 300 + 600, 0] + ayrım [300, 600].

P1'in TABAN SAYILARI (görev istedi): § 1 tablosu madde 4 satırında (iade 300 ve 600 için kart DB, pencere paid / remaining / returned / ownPaid / ownRemaining, taksitler, Hareketler, cari özeti, bakiye).

Testler: g1-iade-kapanan-253 5/5 UTC + İstanbul (g1-m4-yeni-*). Taban kopyası 1/5 — NEDEN: Tahsil Edilen 600 ≠ 300 / 900 ≠ 300, 'İade ile Kapandı' yok, iade satırı yok; yalnız kilitsiz gerileme yeşil (beklenen) (eski-g1-m4.txt). Eşdeğerlik (eski = yeni): Kalan, bakiye, Gecikmiş, Taksitten Kalan, kendi kalanı, kart DB her durumda aynı. e2e (madde 1–2, 4–7) 23/23 UTC + İstanbul (g1-e2e-m45-yeni-*); taban 10 geçti / 11 kırmızı — madde 4 adımında rozet / KPI / iade satırı yok (+ madde 1/2/5/7) (eski-g1-e2e-m45.txt). NOT: e2e koşuları 1e7a069b9'un kodu ile birebir aynı ağaçta (commit'ten önce yalnız düğüm testi g1-tahsilat-siniri değişti).

| Mutant | Değişiklik | Sonuç |
|---|---|---|
| m4a-kaydirma-yok | iade payı collected'dan returned'a kaydırılmaz | YAKALANDI |
| m4b-kismen-iade-ile-kapandi | kısmen iadeyle kapanan taksite de 'İade ile Kapandı' | YAKALANDI (450 durumu) |
| m4c-devirli-kesim-kaydi-yok | yalnız kartın faturasına bağlı iade (kesim kaydı okunmaz) | YAKALANDI (p1-devirli ayrım: devirli ≠ devirsiz) |
| m4d-cari-ozet-liste-kaydirmaz | Cari Listesi `shownTotalsOf`'ta kaydırma | YAŞADI → o kod parçası ÖLÜ (liste yalnız remaining okur, remaining değişmez) → değişiklik GERİ ALINDI (kod tabandaki gibi) |

DERS 59 (madde 4):
| Durum | Beklenen | Ayırt ettiği yanlış yol | Ayırt edemediği |
|---|---|---|---|
| iade 300 | 300 / 300 / 300; 2. taksit rozeti; satır 2:300 | kaydırmayan (600/0), iadeyi 3. taksite yazan (dağıtım sırası), Kalan'ı değiştiren | — |
| iade 600 | 300 / 600 / 0; 2 ve 3 rozet; iki satır | yalnız ilk taksiti işaretleyen | — |
| 450 + iade 300 | 450 / 300 / 150; 2. taksit Ödendi | kısmen kapanana rozet veren; iadeyi taksit tutarına yuvarlayan | — |
| bağsız 100 + iade 300 | 400 / 300 / 200 | bağsız payı iadeye karıştıran | — |
| kilitsiz | iade satırı / rozet yok | her iadeye uygulayan | — |
| devirli (p1-devirli ayrım) | devirli = devirsiz | yalnız `invoice_id` ile bulan | — |

## 11. Madde 3 — B 212 (3) (c): devir fatura kaleminde '(kalan)' eki (commit a6e7121e3)

Yol: belgenin özgün tutarı P4b'nin `withOriginalPayables`'ından (YENİ okuyucu yok). İki çağrı yeri, istekte YALNIZ BİRİ çalışır: (1) routes/accounts.mjs `openDueItems` → `devirPartials` (yönetici gözü: Nakit Akış + Vade Takip adı ve ayrıntısı, takvim / zil `partial`); (2) routes/overview.mjs yetkisiz göz (Cari görüntüleme yetkisi olmayan) projeksiyonu. Yönetici / yetkisiz ayrımı istekte birini seçtiğinden (seesAccounts) istek başına tek çağrı; helper arşiv YILI başına bir salt okunur açılış + o yılın bütün kalemleri tek json_each sorgusu; yeni yıl dosyasındaki devir fatura kalemi kimlikleri tek yıla aittir (iki ardışık devirde öncekinin kalemi `kalem-line:` olur — P4b BİLİNEN SINIRI) → pratikte istek başına BİR arşiv okuması; öğe başına okuma YOK. Devirsiz dosyada / devir fatura kalemi yoksa arşive dokunulmaz (`kalemler.length` / `devirKalemleri.length` kapısı). Veri, göç, tutar, gün, yön, bakiye AYNEN; yalnız `partial` / etiket.

Önce → sonra (veri: A satış 1.200 K'den önce 500 peşin; B satış 900 ödenmemiş; C alış 800 300 peşin; K 31.12.2026, bugün 05.01.2027; devirli dosya programın kendi devriyle):
- Nakit Akış ve Vade Takip, yönetici: "Satış faturası FIS2026000000001" → "Satış faturası FIS2026000000001 (kalan)"; "Alış faturası TED2026000000091" → "… (kalan)"; B "Satış faturası FIS2026000000002" AYNEN (eksiz). = devirsiz.
- Nakit Akış, yetkisiz göz: aynı üç değişim (önce eksiz → sonra A ve C '(kalan)'). = devirsiz.
- Takvim / zil (`/api/workspace/dues` kalemi `partial`): A tam → kalan, C tam → kalan, B tam (AYNEN) → ekranda "₺700,00 (kalan)" (hof-alerts). Devirli takvimin kalem ADI ("Tahsil Edilecek Borç") devirsizdeki ("Tahsil Edilecek Fatura <no>")'dan farklı — bu madde dışında (SONRAKİ SÜRÜME (c)).

Testler: test/g1-kalan-eki-253.test.mjs (4: yönetici Nakit Akış, Vade Takip, takvim, yetkisiz Nakit Akış; her biri devirli = devirsiz, devirsiz beklenen sayılar elle). Yeni 4/4 UTC + İstanbul (g1-m3-yeni-UTC / g1-m3-yeni-Istanbul). Taban kopyası 0/4 — NEDEN: devirli A ve C eksiz ("Satış faturası FIS2026000000001"), takvim "tam"; devirsiz çıktısı tabanda YENİ ile birebir aynı (eşdeğerlik kâhini: devirsiz yol değişmedi) (eski-g1-m3.txt).

| Mutant | Değişiklik | Sonuç |
|---|---|---|
| m3a-yonetici-yolu-yok | openDueItems `devirPartials` çağrılmaz | YAKALANDI (3: yönetici, Vade Takip, takvim) |
| m3b-yetkisiz-yolu-yok | yetkisiz projeksiyonda özgün tutar okunmaz | YAKALANDI (1: yetkisiz) |
| m3c-hepsine-kalan | her devir fatura kalemine '(kalan)' | YAKALANDI (3: B eksiz beklenir) |
| m3d-yalniz-satis | yalnız satış kalemleri | YAKALANDI (3: C alış) |

DERS 59 (madde 3):
| Durum | Beklenen | Ayırt ettiği yanlış yol | Ayırt edemediği |
|---|---|---|---|
| A 1.200 / 500 peşin | '(kalan)', 700 | kalemin kendi tutarı (taban), tutarı değiştiren | — |
| B 900 ödenmemiş | eksiz, 900 | her kaleme ek yazan | — |
| C alış 800 / 300 | 'Alış faturası … (kalan)', 500, çıkış | yalnız satışa bakan | — |
| dört ekran ayrı | dördü = devirsiz | yalnız birini düzelten | K sonrası kısmen ödenmiş kalem (taban da '(kalan)' veriyordu — eklenmedi; DENENMEYEN) |

## 12. KOMŞU LİSTESİ — madde 5 / 4 / 3 (ana oturum koşar; ders 10 / 60) ve bu ajanın koştukları
Komutlar:
- madde 4: `git grep -l -E "totals\.(paid|returned)|returnClosed|returnRows|İade ile Kapan|heldCutItems" -- test | grep -v '^test/bagimsiz/'` (55 dosya; içinde test/mutabakat/motor.mjs, test/guvenilirlik/iade-onarim-veri.mjs, test/tyk-mutasyon-250.mjs, e2e senaryo-211 / 220 / izt2 / izt4).
- madde 5: `git grep -l -E "ownRemaining|collectLeft|plan-overpay|plan-paid" -- test | grep -v '^test/bagimsiz/'` (32 dosya; e2e senaryo-k8-230).
- madde 3: `git grep -l -E "nakit-akisi|vade-takip|/api/workspace/dues|openDueItems|dueItems" -- 'test/*.test.mjs' | xargs grep -l -E "devir|Devir"` (19 dosya).
Bu ajanın koştuğu (İstanbul TZ, kanıt docs/kanit/2026-12-21/g1-m345/): g1-m5-komsu 168/168 (madde 5: banka-230-k8-taksit, p1b, p1c-kapsayan, ud4586e, tyk-birlesik8-ekranlar, tyk-kapanis + 5 kaynak tarayıcı); g1-m45-komsu 383/384 (39 dosya: P1 ailesinin bütün düğüm testleri, kilit3/4b*, ud4586b–e, tyk-*, banka-230-k8, iade-kapama-k1, bütün g1 testleri + 5 kaynak tarayıcı; tek kırmızı kendi testim g1-tahsilat-siniri A'nın 'Tahsil Edilen 900' beklentisiydi — madde 4'ün karar metni gereği 300 + 600 olarak düzeltildi, yeniden 11/11 iki TZ); g1-m3-komsu 393/393 (28 dosya: yukarıdaki 19 + p4b-devirli-raporlar, devir-ktb-sirayla-mahsup, devir-d4c3-b5, projeksiyon-vade-246 + 5 kaynak tarayıcı; liste g1-m3-komsu-liste.txt).
Ana oturuma kalan: tam `npm test`; e2e senaryo-211, 220, izt2-250, izt4-250, k8-230, kilit4b3-252, kilit3-takvim-252 (madde 7'nin cümlesi — § 8), p3a-devir-253, cari-vade-245 ve ci.yml'nin bütün e2e'si; mutabakat + güvenilirlik (ders 60 — madde 4 GÖSTERİLEN `paid`'i değiştirir: motor.mjs 'rapor = ekran' halkası iki tarafı da aynı `plans().list`'ten okur (rapor taksit-kartlari ve /api/workspace/plans aynı withQueue) — eşit kalması beklenir, model halkası `ownPaid` okur (değişmedi); koşulmadı → DOĞRULANMADI); kâhin `npm run test:kahin-cari` (aşağıda (b)) ve `test:kahin-defter`.

## 13. KULLANICIYA SORULMALI
- Yok (para / kapama / defter kuralı değişmedi; S-K4B3-1 = C karar metni uygulandı). Aşağıdaki (b) ve (c) gösterim yorumudur, baş mimara.

## 14. BAŞ MİMAR KARARI GEREKİYOR
(a) Madde 5 — kart penceresinin '+ Tahsilat' formu: kapsayan Mevcut Borç kartının kilitli iade sınıfında (iade 300) kart penceresinin `ownRemaining`'i 900 (detailView'in `withHeld`'i coverKeptLeft UYGULAMAZ), sunucunun sınırı 600 (bağsız 100 ile 500). Cari kartındaki seçici artık 600 / 500 gösteriyor; kart penceresinin formu / önerisi hâlâ 900 → 600,01–900 arası 409. Pencerenin sayısını değiştirmek BAŞKA EKRANIN SAYISINI değiştirir (görev: DUR) → kodlanmadı. Öneri: kart penceresine de `collectLeft` (aynı `roomOf`) — ayrı karar; ya da Cari Listesi `planOwnRemaining` ile birlikte coverKeptLeft'e geçirmek.
(b) Madde 4 — 'Tahsil Edilen' (totals.paid) artık bu sınıfta yalnız parayı sayar. Bunu okuyan yerler: (1) kâhin cari sürücüsü (test/bagimsiz/cari/kos.mjs 1072 / 1082) `kart:…:odenen` = `totals.paid` ve `taksitN:odenen` = `it.paid` → kilitli iade sınıfındaki hücreler (d75 / KS41 / K4B3 aileleri) bu turda kâhinle FARKLI çıkacak (kâhin 'odenen'i iade dahil mi modelliyor — kâhin kodunu görmedim; `npm run test:kahin-cari` koşulmadı → DOĞRULANMADI). Kâhin bakımı (S-K4B3-1 = C'nin 'odenen' tanımı) ya da sürücünün `paid + returned` okuması — ders 5 / 40 gereği kâhin tarafında karar ana oturumun; (2) 8 komşu düğüm testi kapananı `paid + returned` okuyacak biçimde değiştirildi (beklenen SAYILAR aynen; ayrım g1-iade-kapanan'da) — bunun kâhine 'uydurma' sayılmaması için kararla kayda geçmeli.
(c) Madde 4 — 'İade ile Kapanan' AYRI GÖSTERGE: kart penceresinde ayrı kutu açılmadı; mevcut KPI metni "· iade / değersiz ile kapanan ₺X" (Tahsil Edilen kutusunun altı; kilitsiz iadede de kullanılan) bu sınıfta da dolar, API `totals.returned` dolu. Dört kutu düzeni (Toplam / Tahsil Edilen / Kalan / Geciken) korunsun diye. Ayrı kutu istenirse küçük istemci işi.
(d) Madde 1 (ana yanıttan sürer): kaynaksız 'Eski Satış' POS iadesi de 'Kalan / Kapandı' notu alır (kuyrukta ayrı kalem olduğu için).
(e) Madde 7 (ana yanıttan sürer): e2e senaryo-kilit3-takvim-252'nin Selim beklentisi yeni cümleye göre güncellenmeli (§ 8).

## 15. SONRAKİ SÜRÜME
(a) Satıştan İade formunun boş satırında (asıl fatura seçilmeden) iletinin başında kalan "· " ayıracı ("· 0 yazılırsa iade edilmez"; görünüm, sayı değil — madde 2'nin artığı).
(b) Madde 4 — `heldNotesOf` byNote'u olan her kart için iki küçük dizinli sorgu yapar (Taksitler listesi / raporlar her kart için withQueue çağırır; byNote'suz kartta sorgu yok). 100 bin veride ölçülmedi (ölçüm ana oturumun — ders 53); HIZ İLKESİ gereği yalnız saniye düzeyinde fark bulgudur. Gerekirse toplu (tek sorgu) önbellek.
(c) Madde 3 — devirli takvim / zil kaleminin ADI 'Tahsil Edilecek Borç' (+ açıklama 'Devir: <no> (<gün>)'), devirsizde 'Tahsil Edilecek Fatura <no>'; P3a yalnız Nakit Akış / Vade Takip adını eşitledi. '(kalan)' artık eşit; ad farkı ayrı iş.

## 16. DOĞRULANMADI
- Kâhin karşılaştırması (`npm run test:kahin-cari`, `test:kahin-defter`) — görev dışı; madde 4 'odenen' hücrelerini etkiler (§ 14 (b)); madde 1'in d94 / k41-07 kaydı (§ 8).
- Mutabakat / güvenilirlik (§ 12).
- `hof-promises.js` (görev metninde 'kart penceresi — DOĞRULANMADI, koddan bul'): kart penceresi hof-plans.js'te; hof-promises.js'e dokunulmadı.
- Windows (CI'de).

## 17. DENENMEYEN
- Tam `npm test`, ci.yml'nin bütün e2e'si, hız ölçümü (görev dışı — ana oturum).
- Madde 3 için ekran görüntüsü (API düzeyinde dört ekran verisi denetlendi; ekran yürüyüşünde Nakit Akış / Vade Takip / zilde '(kalan)' okunmalı).
- Madde 3: K'den SONRA kısmen ödenmiş devir kalemi (tabanda da '(kalan)' — kapı `!item.partial`); alış faturasında takvim (yalnız `partial` denetlendi, yön 'out').
- Madde 4: kapsayan kartta (keptCovers) gerileme — kuyruk zaten 'İade ile Kapanan' veriyor, `heldNotesOf` hariç tutar; ayrı test yok (komşu p1c-kapsayan-kart-253 ve ud4586e yeşil).
- Madde 4: iki ardışık devir; eski sürümden (v2.5.2) gelen kilitli iade verisi (kesim kaydı olmayan) — P1'in göç testleri (p1-goc68, p1-v251-karsilastirma) yeşil, ayrıca denenmedi.
- Madde 5: Cari Listesi `planOwnRemaining` (değiştirilmedi).
- İnsan hızında klavye (ders 12) — e2e gerçek tıklamayla.

## 18. CI listesine eklenecek
- test/e2e/senaryo-g1-kart-253.mjs (ci.yml e2e adımı + package.json `test:senaryo-g1-kart-253` betiği; 23 denetim: madde 1, 2, 4, 5, 7). Düğüm testleri (g1-pos-iade-kalan, g1-kart-notlari, g1-tahsilat-siniri, g1-iade-kapanan, g1-kalan-eki) `test/**/*.test.mjs` deseniyle zaten koşar.

## 19. Kılavuz metni önerisi (kılavuza dokunulmadı)
- Cari Kartı › Hareketler: "POS'tan yapılan ayrı iadenin satırında kalan tutar 'Kalan ₺…' diye yazar; kapanınca 'Kapandı' görünür."
- Taksit Kartı: "Kilitli döneme ait taksitli faturaya sonradan iade yazılırsa iadenin kapattığı taksit 'İade ile Kapandı' olur; Hareketler'de iade satırı görünür. Bu tutar tahsilat değildir, Kasa'ya girmez; Tahsil Edilen'de sayılmaz, 'iade ile kapanan' olarak ayrıca yazar."
- Tahsilat: "Cari kartından Tahsilat'ta kart listesinde, karta yazılabilecek en çok tutar görünür; kartın yazılabilir kalanı yoksa kart listede çıkmaz."

## 20. Commit listesi (taban 0f07fcb3d üstüne)
8ab3fbd15 madde 1 · 85ef7a3d0 madde 2, 6, 7 · 32822a2dd ekran senaryosu · ed692edd4 kanıt (ana yanıt) · 3fdd50904 rapor taslağı (ANA YANIT HAZIR) · 550a061ef madde 5 · 1e7a069b9 madde 4 · a6e7121e3 madde 3 · (bu rapor ve docs/kanit/2026-12-21/g1-m345 — son commit, aşağıda)

## 21. Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç> && export HUKUK_LICENSE_URL=http://127.0.0.1:9
for tz in UTC Europe/Istanbul; do TZ=$tz node tools/kanit.mjs kos g1-dugum-$tz -- node --test test/g1-pos-iade-kalan-253.test.mjs test/g1-kart-notlari-253.test.mjs test/g1-tahsilat-siniri-253.test.mjs test/g1-iade-kapanan-253.test.mjs test/g1-kalan-eki-253.test.mjs; done
TZ=UTC node tools/kanit.mjs kos g1-e2e -- node test/e2e/senaryo-g1-kart-253.mjs
# eski kod kırmızısı: git worktree add --detach <kopya> 0f07fcb3d; yeni testleri (5 düğüm + e2e) kopyaya al, aynı komutlar → beklenen: 1/7, 0/3, 0/6, 1/5, 0/4; e2e 10 geçti / 11 kırmızı
# komşular: § 12'deki üç git grep listesi; npm run test:kahin-cari; npm run test:kahin-defter; mutabakat + güvenilirlik (ders 60)
```
