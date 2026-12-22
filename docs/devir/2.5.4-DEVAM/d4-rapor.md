# 2.5.4 d4 — taksit kartının tahsilat formu: rapor

ANA YANIT HAZIR: b41c6f39a (kod) · e5a7c591b (testlerin son hâli). Taban t254-d5p1 = c836045ea. Yedek dalı `claude/ajan-254-d4`.
SONUÇ: iş emrinin 5 maddesi yapıldı. Kalıcı test yeni kodda 16/16 (UTC ve Europe/Istanbul), eski kodda 12 kırmızı / 4 yeşil (iki TZ). Para sayısı, kapama sırası, 409 kuralı ve göç değişmedi.
DİKKAT: iş emrinin dışında bir okuyucu daha vardı (`test/mutabakat/motor.mjs`) — aşağıda ALAN DIŞI.

## Değişen gözlenebilir davranış (önce → sonra; kart 3 × 300)
| Ekran | Önce | Sonra |
|---|---|---|
| Tahsilat Gir, not (avans 100 + faturasız stok iadesi 300) | "Carinin avansı bu kartın 400,00 TL'sini kapatıyor." | "… 100,00 TL'sini …" |
| Aynı not, yalnız stok iadesi 300 / yalnız alış 300 | 300,00 TL avans yazıyordu | not yok |
| Aynı not, avanssız karışık (kart tahsilatı 150 + 200, stok iadesi 300, kilitli iade 300) | 250,00 TL avans yazıyordu | not yok |
| Tahsilat Gir, açıklama cümlesi (yalnız alış 300 / Alacak Yaz) | "(carinin avansıyla kapalı görünüyor)" | "(carinin alacağıyla kapalı görünüyor)" |
| Tahsilat Gir, Hangi Taksite | "1. taksit · 01.02.2027 · kalan ₺300,00" | sonuna neden: "(₺150,00 kadarı iade / değersiz ile kapalı görünüyor)"; sıra, değer, kalan aynı; seçilebilir |
| Kayıt sayfası, Taksit Planı (fatura kartı, kilitli iade 300) | ₺ üç satırda; form "sıradaki 1. taksit" | ₺ yalnız 2. ve 3.'de; form "sıradaki 2. taksit ₺300,00 (40 gün kaldı)" |
| Zil / Vade Takip yolu (tek taksit 900, iade 300, tutar 900 ile gelirse) | 900,00 | 600,00 (sınırın altındaki 250,00 aynen) |
| API | `totals.collectLeft` | `collectLeft` (kart penceresi, kayıt, cari kartı özeti; aynı kartlarda, aynı sayı) |

Üç nedenli birleşimlerin metni iş emrinde yoktu, aynı kalıpla yazıldı: "iade / değersiz ve carinin alacağıyla", "carinin avansı ve alacağıyla", "iade / değersiz, carinin avansı ve alacağıyla".

## Maddeler
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1 | alan üst düzeye; yazan plans.mjs withRoom, accounts.mjs özet; okuyan hof-plans.js editEntry, hof-accounts.js collect; tek commit | d4 "ÜST düzeyinde", E12–E16; g1-tahsilat-siniri | bitti |
| 2 | forCase: withRoom(plan, withHeld(plan, …)) | d4 "forCase = kart penceresi" × 4, E10 / E11; ekran E10 / E11 | bitti |
| 3 | cardAdvance, not = min(covered, cardAdvance), tek rowState | E1–E6 | bitti |
| 4 | liste etiketi | E1–E4, E6, E7; ekran E1, E7 | bitti |
| 5 | amount → capText | E15; ekran E15 | bitti |

## Koşular (docs/kanit/2026-12-22/d4-*)
- Yeni kod: d4 testi 16/16 UTC, 16/16 İstanbul. Beklentisi değişen dört dosya 31/31 UTC, 31/31 İstanbul. g1 / p1 / p1-ikinci-kesim / d5-iade 119/119 UTC; tyk-* + whatsapp-onizleme 195/195 UTC; kaynak tarayıcılar 78/78.
  Alan koşuları 04f111e9c üzerinde; ondan sonra yalnız d4 testi ve ekran senaryosu değişti (ürün kodu aynı).
- Ekran: senaryo-g1-kart-253 57/57 (İstanbul ve UTC), senaryo-tyk-tur2a-250 51/51 (İstanbul).
- Eski kod (ayrı kopya): d4 12 kırmızı, nedenleri okundu: E1 "400,00" ↔ 100,00; E2 / E3 "300,00", E6 "250,00" ↔ not yok; E7 ve satır nedenleri açıklamasız; E10 "sıradaki 1. taksit"; forCase ownRemaining 300 ↔ 0;
  alan üst düzeyde yok; E15 900,00 ↔ 600,00. Yeşil kalan 4: E4, E5 (bugün de doğruydu), forCase avanslı ve tek taksitli. Beklentisi değişen dosyalar eski kodda 14 kırmızı / 17 yeşil.

## DERS 59
| Hücre | Beklenen | Ayırdığı yanlış kod |
|---|---|---|
| E1 / E2 / E3 | 100,00 / yok / yok | bütün farka avans diyen (400 / 300 / 300) |
| E5 | 100,00 | covered − returned (100 − 300 → not yok) |
| E6 not | yok | satır satır Σ(paid − ownPaid) (150) |
| E6 satır | "iade / değersiz ile" | satırda kart tavanını unutan ("… ve carinin avansıyla") |
| E7 | neden yalnız 1. taksitte | nedeni yalnız sınıra bakarak her satıra yazan |
| E10 / E11 | 2. taksit; [0, 300, 300] | kayıtta tutulan payı atlayan (1. taksit; üç satır) |
| E12–E16 | 600,00; 600,01 → 409; sınırı 0 olan kart seçicide yok | okuyucusu unutulan yol (900 / kart önerilir) |

## Mutant (8 / 8 yakalandı)
forCase tutulan payı atlar → E10, forCase × 2 · form eski yeri okur → E12–E16 · seçici eski yeri okur → E12–E16 · not bütün fark → E1, E2, E3, E6 · not satır toplamı → E6 · satırda kart tavanı yok → E6 satır
(ilk turda YAŞADI, hücre bunun için eklendi) · zil sınırsız → E12–E16 · cari özeti alanı yazmaz → alanın yeri, E12–E16 (tek test; hangi satırda düştüğü mutant çıktısında yok).

## Dosyalar
server/routes/plans.mjs, server/routes/accounts.mjs, client/assets/hof-plans.js, client/assets/hof-accounts.js; test: d4-tahsilat-formu-254 (yeni), g1-tahsilat-siniri-253, whatsapp-onizleme-olcek-248,
tyk-tur2b1-250 (kilitli iadeli kendi kartı hücresi eklendi), e2e/senaryo-g1-kart-253 (4 adım). `waFacts`, `detail`, `waOverdueOf` satırlarına dokunulmadı.
ALAN DIŞI: test/mutabakat/motor.mjs ve test/p1-motor-k8-253.test.mjs. Motor `totals.collectLeft` okuyordu; alan taşınınca hata vermeden kartın kendi kalanına düşüp Uzun Doğrulama'da yanlış sınır beklerdi.
Yeni `roomOfWindow` üst düzeyi, yoksa (2.5.3 kodu sürülürken) eski yeri okur.
bulut / tools / packaging / launcher bu alanları okumuyor (git grep boş). CI listesine eklenecek yeni senaryo dosyası yok.

## İŞ EMRİ EKSİK / açıklama
- E5 hücresi yalnız faturanın KENDİ kartında 100,00 verir; Mevcut Borç kartında sınır zaten görünen Kalan olduğundan min(covered, cardAdv) = 0 → not yok (g1-tahsilat-siniri (a2) de bunu bekliyor). Test kendi kartıyla kuruldu.
- DONMUŞ SAAT: `fixed: true` saatte kilitli iade son taksiti, akan saatte ilk taksiti kapatıyor (bütün kayıtlar aynı ana yazılıyor). Kalıcı test bu yüzden akan saatte (ders 14). Donmuş saatle yazılmış eski testler ayrıca incelenmedi.

## BAŞ MİMAR KARARI GEREKİYOR
1. Tek taksitli kapsayan kartta etiket "kalan ₺600,00 (₺300,00 kadarı iade / değersiz ile kapalı görünüyor)": 600 sınırdan geçmiş sayıdır, 300 onun içinde değil; "kalan 300" diye okunabilir. Cümle bugün de böyleydi, şimdi
   listede de görünür. Öneri: kalan sınırla kesildiyse parantez yazılmasın. İş emri "sözler AYNEN" dediği için değiştirilmedi.
2. Kapalı duran seçim kutusunda nedenin sonu kesiliyor ("… (₺150,00 kadarı iade / değersiz il"); açılan listede tamamı görünmeli (yerel liste, ekran görüntüsü alınamadı). Öneri: böyle kalsın ya da kısa söz: "iadeyle kapalı".

## SONRAKİ SÜRÜME
- "carinin alacağıyla" artan paydır: donmuş saatte bir veride (kart tahsilatı 3. taksite bağlı + kilitli iade) alacak yokken çıktı; akan saatte 70 kartlık rastgele aramada 0.

## KULLANICIYA SORULMALI
Yok.

## KOMŞU LİSTESİ (ana oturum / CI)
Koşulmadı: banka-230-k8-taksit, bulgu-223, c7bfix-kart-kapat-kuyruk-250, devir-p345e-matris-253, devir-p4a-yaslandirma-253, dkfix-s234-kapali-kart-250, iade-210-onarim, mi1-taksit-no-251, tablodan-aktar-244,
ud4586e-kilit-kaydi-252, ux18-cek-fatura-244; mutabakat ve güvenilirlik (motor değişti; ders 60); e2e/run, senaryo-kayit-tahsilat-244, senaryo-pil-karti-245 (kayıt ve zil yolları).

## DENENMEYEN / DOĞRULANMADI
- Tam npm test, e2e yığını, mutabakat / güvenilirlik tohumları, kâhin karşılaştırması, gerçek veri, hız, Windows, CI: denenmedi. Kayıt yolunda kart başına tutulan pay okuması eklendi; süresi ölçülmedi.
- Alan koşuları (g1 / p1 / tyk) yalnız UTC'de; İstanbul'da yalnız beklentisi değişen dört dosya.
- E15 ekranda zilin çağırdığı işlevle (HOF.plans.pay) denendi; zildeki düğmeye tıklanmadı.
- Muhasebe / personel rolüyle form, telefon ekranı: denenmedi.
