# Birleşik düzeltme turu — K ajanı RAPORU (2.5.2)

SÜREN KOŞU: yok (bütün koşular bitti; arka plan işi yok).

Taban `t252-s7-d` = c319431b4 · yedek dalı `claude/ajan-252-birlesik-k` · tasarım notu `docs/devir/2.5.2-DEVAM/birlesik-k-tasarim.md` · göç YOK · kılavuza dokunulmadı.

## EN BAŞTA — değişen gözlenebilir davranış (önce → sonra)

1. **Mutabakat Testi'nde "Kilit Günündeki Cari Bakiyeleri (Ana Defter = Cari Ekstresi)" satırı ÇIKTI** (S-BITIS-1 = A (5)). Önce: kilitli şirkette tam taramada bu satır görünüyordu; ayrışınca kırmızı ve kapıyı engelleyen sapma sayılıyordu (örnek — banka-210 onarım dosyası: "1 Onarım Müşterisi: defter -70 / cari ekstresi -75", fark 5; S7B1-B = C'nin ters sıralı Excel kartı dosyasında kilitten sonra kırmızı). Sonra: satır hiçbir dosyada yok; öbür denetim satırları aynı (denetim listesi t252-s7-oncesi ile karşılaştırması HIZ bölümünde). Ekran: Mutabakat Testi penceresi (Genel Bakış → Mutabakat).
2. **2.5.1'in (ve öncesinin) yazdığı, yazım anı işareti olmayan satış iadesi 2.5.1'deki gibi** (S-KTA2-1 = B). Önce (taban): 2.5.1'de kilit 31.12 varken 10.01'de yazılmış iade, 2.5.2'ye geçince kilit kuralına giriyordu — asıl fatura (SKF2) açık 0, Gecikmiş Borç 0, taksit kartı toplam / ödenen / kalan 600 / 600 / 0. Sonra: 2.5.1'deki gibi SKF2 300 açık, Gecikmiş Borç 300, kart 600 / 300 / 300. Cari bakiyesi iki durumda da 600 (değişmedi). Ekranlar: Açık Faturalar, cari kartı (taksit kartı), Genel Bakış Gecikmiş Borç, Vade Takip. 2.5.2'nin yazdığı (işaretli) iadede DEĞİŞİKLİK YOK (d79: kilit varken yazılmış → kural; d81: kilitsizken yazılmış → kural yok).
3. **d82 — program DEĞİŞMEDİ.** Görev metninin "2.5.1'deki gibi iade belgesi 300 açık" öncülü ölçümle tutmadı (2.5.1'de 0); kapama kuralı soru olarak aşağıda (KULLANICIYA SORULMALI 1).

Değişen ürün dosyaları: `server/lib/integrity.mjs` (yalnız `party:accounts-at-lock` bloğu silindi, 30 satır), `server/lib/obligation-queue.mjs` (`returnBondGate` tek satır + açıklama). Test: `test/kta2-d81-iade-bag-252.test.mjs` (beklenti bilerek değişti — ders 28 / 51); silinen: `test/devir-ktb-kilit-cari.test.mjs`, `test/fixtures/ktb-kilit-cari-olcum.mjs`.

## DENETİM ÇIKARMA TABLOSU

| dosya / alt test | taban UTC | taban İstanbul | sende UTC | sende İstanbul |
|---|---|---|---|---|
| banka-210-onarim v2.0.26 ("onarımdan sonra kapıyı engelleyen sapma kalmamalı") | KIRMIZI — `party:accounts-at-lock` (defter -70 / cari ekstresi -75) | KIRMIZI (aynı) | yeşil | yeşil |
| banka-210-onarim v2.0.25 | KIRMIZI (aynı neden) | KIRMIZI | yeşil | yeşil |
| s127-tek-kez-250 vi ("yeni kuralla donan dönemde kural farkı yok") | KIRMIZI — `+ ['party:accounts-at-lock'] - []` | KIRMIZI | yeşil | yeşil |
| s127-tek-kez-250 v | KIRMIZI — `+ ['party:accounts-at-lock'] - []` | KIRMIZI | yeşil | yeşil |
| t3hiz-esdegerlik-250 H3 ("5 store dışı yazım: … hakemiyle farklı") | KIRMIZI — sapma listesinde fazladan `'party:accounts-at-lock '` | KIRMIZI | yeşil | yeşil |
| üç dosyanın toplamı | 10 / 15 | 10 / 15 | **15 / 15** | **15 / 15** |

Üç dosyaya DOKUNULMADI. Kanıt: `docs/kanit/2026-12-10/birlesik-k-0/birlesik-k-taban-s7b1-*`, `docs/kanit/2026-12-10/birlesik-k-1/` (s7b1 yeni × iki TZ).
İz taraması: `git grep -n -I -e 'accounts-at-lock' -e 'ktb-kilit-cari' -e 'Kilit Günündeki Cari' -- server client test tools .github package.json docs/kilavuz test/bagimsiz` → BOŞ. Aynı tarama dört kuru birleşim ağacında da BOŞ. Silinen adları yalnız tarihçe belgeleri anıyor (`docs/devir/2.5.2-DEVAM/ktb-rapor.md`, `s7b1-istem.txt`, `s7b1-uret.py` — dokunulmadı).
Mutabakat önbellek anahtarı (`fingerprintNow`) eski kod (11.10.2026), KTB'den gelmiyor — dokunulmadı. t252-s7-oncesi'ye göre `integrity.mjs`'te kalan fark yalnız KTA-X / KTA-POS2'nin satırları.

## D82 TABLOSU (senaryo `d82-c5c-fazla-odeme-taksitli-fatura-iadesi`; kâhin koşucusu, mutasyonsuz, iki TZ AYNI)

| program | örnek | SIP açık | TFP açık | P bakiye | SIR açık (kilit VARKEN yazılmış iade) |
|---|---|---|---|---|---|
| taban s7-d | d82 aynen (iade kilitsiz, kilit SONRA) | 0 | 0 | −350 | 300 |
| taban s7-d | hiç kilit yok | 0 | 0 | −350 | 0 |
| 6298aec5d (KTA-2'den ÖNCE) | d82 aynen | 300 | 0 | −350 | 300 |
| 6298aec5d | hiç kilit yok | 0 | 0 | −350 | 0 |
| **v2.5.1** (gerçek kod) | d82 aynen | **0** | 0 | −350 | 300 |
| v2.5.1 | hiç kilit yok | 0 | 0 | −350 | 0 |
| **sende** (tam kâhin koşusu, UTC) | d82 aynen | **0** | 0 | −350 | 300 |

Hüküm: kilitsizken yazılmış iade (P) tabanda 2.5.1 ile ve hiç kilit olmayan eşiyle AYNI. KTA-2'den önceki 300, S-KLDK-2 = A kilit dalının kilitsizken yazılmış iadeye de uygulanmasının yan ürünüydü — S-K4B3-2 = B tam bunu kaldırdı (kök neden satırı: `returnBondGate` / `returnWrittenLocked`, 3b1b39f6b — istenen davranış). Kâhin, hiç kilit olmayan eşte de SIP 300 bekliyor (etiket AJAN, sınıf İNCELE) → ayrışma kilitle ilgili değil, kâhinin iade belgesi / avans dağılımı kuralı ile programın 2.5.1'den beri kapaması arasında. "Düzeltme" 2.5.1'den ve kilitsiz eşinden AYRILAN yeni kapama kuralı olur (ders 43) → **KODLANMADI**. Kanıt: `docs/kanit/2026-12-10/birlesik-k-0/d82-olcum/ozet.txt`.

## S-KTA2-1 TABLOSU (taksitli satış faturası SKF 600 → kart; SKF2 300; iade 300; kilit 31.12; bugün 20.01.2027)

| iade | nasıl yazıldı | açık fatura SKF2 | Gecikmiş | kart toplam / ödenen / kalan | bakiye | taban | sende |
|---|---|---|---|---|---|---|---|
| işaretli (2.5.2) | kilitsizken yazıldı, kilit SONRA 31.12 (d81) | 300 | 300 | 600 / 300 / 300 | 600 | aynı | aynı |
| işaretli (2.5.2) | kilit 31.12 VARKEN yazıldı (d79) | 0 | 0 | 600 / 600 / 0 | 600 | aynı | aynı |
| işaretli (2.5.2) | kilit VARKEN yazıldı, kilit kaldırıldı / 30.11'e çekildi | 300 | 300 | 600 / 300 / 300 | 600 | aynı | aynı |
| **işaretsiz — v2.5.1 verisi** | 2.5.1'de kilitsiz yazıldı, kilit 2.5.1'de SONRA | 300 | 300 | 600 / 300 / 300 | 600 | aynı (2.5.1 = 2.5.2) | aynı |
| **işaretsiz — v2.5.1 verisi** | 2.5.1'de kilitsiz yazıldı, kilit 2.5.2'de SONRA | 300 | 300 | 600 / 300 / 300 | 600 | aynı | aynı |
| **işaretsiz — v2.5.1 verisi** | **2.5.1'de kilit 31.12 VARKEN yazıldı** | **300** | **300** | **600 / 300 / 300** | 600 | **0 / 0 / 600-600-0 (KIRMIZI)** | **2.5.1 gibi (yeşil)** |
| **işaretsiz — v2.5.1 verisi** | 2.5.1'de kilitliyken yazıldı, kilit 2.5.2'de İLERİ 07.01 | **300** | **300** | **600 / 300 / 300** | 600 | **KIRMIZI (kural)** | **yeşil** |

v2.5.1 satırları: veri 2.5.1'in GERÇEK koduyla (etiket `v2.5.1`, `git archive` kopyası) üretilir, aynı veri 2.5.2'de açılır; "eski" = 2.5.1'in kendi sayısı, "yeni" = 2.5.2'nin sayısı (test `test/kta2-d81-iade-bag-252.test.mjs`). Tabanda bu test UTC 15 / 18, İstanbul 15 / 18 — 3 kırmızı, beklenen nedenle (birim: işaretsiz satış iadesinde `writeLock '2026-12-31'` geldi, `{lockable:false}` beklendi; v2.5.1 iki testi: `yeni {kart:[60000,60000,0], skf2:0, gecikmis:0}` ≠ `eski {kart:[60000,30000,30000], skf2:30000, gecikmis:30000}`). Sende 18 / 18 iki TZ. Kanıt `docs/kanit/2026-12-10/birlesik-k-1/`.
Alış iadesi (işaretsiz) karara GİRMEZ — kilit geçmişinden okunmaya devam eder (BM-KTA2-R (8); BİLİNEN SINIR; birim testi tutar).

**100 bin veride işaretsiz kip** (2.5.1 verisi gibi: 4.558 satış iadesinin yazım anı işareti ölçüm kopyasında silindi — 2.332 düzenli iade kilit VARKEN yazılmıştı; kilit 30.06.2026; UTC; taban ↔ sen, `hiz/fark-cari.mjs` + `fark-cari-sonuc.txt`): Cari Listesi'nde **yalnız toplam satırındaki taksit kartı kalanı** değişti — `totals.planRemaining` taban 32.669.643,04 → sen **32.738.194,15** (+68.551,11 TL: tabanın kilit geçmişinden 'kilit varken yazıldı' saydığı işaretsiz iadeler artık kural dışı — S-KTA2-1 = B'nin beklenen etkisi, yön küçük örnekteki gibi kart kalanı artıyor); ilk sayfanın 300 cari satırı, Açık Faturalar (ilk 200 satır), Genel Bakış ve Mutabakat taban = sen (alan alan). İşaretli veride (gerçek 2.5.2 verisi) bütün okumalar taban = sen (yanıt özeti, iki TZ).

### GİRDİ (K) — dk-s7 (b): devirli = devirsiz
Araştırma (`docs/kanit/2026-12-10/birlesik-k-2/devirli-iade/devirli-iade.mjs`; saat akar): üç iade × devirli / devirsiz × taban / sen × UTC / İstanbul.

| iade | işaret (devirsiz / devirli) | devirsiz: kart · SKF2 · bakiye / gecikmiş | devirli | taban = sen |
|---|---|---|---|---|
| W1_S — kilitten önce kesilmiş, devirle arşive düşen faturaya 10.01 iadesi | 1 / null | 600-600-0 · 0 · 600 / 0 | aynı | evet |
| W2_T (d81) — kilitsizken yazıldı, kilit sonra | 0 / 0 | 600-300-300 · 300 · 600 / 300 | aynı | evet |
| W2_U (d79) — kilit varken yazıldı | 1 / 1 | 600-600-0 · 0 · 600 / 0 | aynı | evet |

Dört koşunun dördünde `farkli = []`. Not: ilk koşu sabit saatle yapılmıştı (kilit ile iade aynı ana düştü, W1_S yanlış ayrıştı) — GEÇERSİZ sayıldı, saat akar hâliyle yinelendi. Arşivdeki faturaya yazılan iadede işaretin `null` olması D ajanının yolu (`routes/invoices.mjs`); sayıya yansımıyor (devirli = devirsiz). sur8'den bana düşen bulgu yok.

## YAPIM (kâhin cari, tam koşu)

| paket | kayıt | taban | sen |
|---|---|---|---|
| Birleşik düzeltme turu — d82 kilitsiz iade belgesi (KTA-2 gerilemesi) | 3 | açık (31 / 34) | **açık (31 / 34)** — kod yazılmadı (D82 hükmü); kapanması kullanıcı yanıtına bağlı |
| Birleşik düzeltme turu — ayrı POS iadesi kaleminin Kalan'ı (BM-KALEM-KALAN) | 4 (d77, d83, d84, d85 birer) | açık | **açık** (2.5.3'e ertelendi — görev metni) |
| KC-38 — d81 kart gösterimi | 6 (d81, d86, d87 ikişer) | açık | açık (benim kapsamımda değil) |

## DERS 59 TABLOSU

| beklenen | doğru yol | yanlış yol (hangi kod bu testi geçerdi?) | ayırt eder mi |
|---|---|---|---|
| v2.5.1 kilitliyken yazılmış işaretsiz iade → ESKI_GIBI (SKF2 300, gecikmiş 300, kart 600/300/300) | işaretsiz satış iadesi kural dışı | taban kodu (işaretsiz → kilit geçmişi) → KURAL (0 / 0 / 600-600-0) | evet (her alanda farklı) |
| aynı, kilit İLERİ 07.01 | kural dışı | "kilit geçmişi yerine güncel kilit" → KURAL | evet |
| işaretli d79 → KURAL | işaret 1 → kural | "her satış iadesi kural dışı" (m7 benzeri / m5) → ESKI_GIBI | evet (kilit4b3 / 4b4 / d81 tablo kırmızı) |
| işaretli d81 → ESKI_GIBI | işaret 0 → kural dışı | "işarete bakmadan kilit geçmişi" (m1) → KURAL | evet |
| bakiye 600 | — | iki yolda da 600 | HAYIR — tek başına ayırt edici sayılmadı, kart / SKF2 / gecikmiş ile birlikte |

Yalnız `kind`e bakıp işareti okumayan kod v2.5.1 testlerini geçerdi ama işaretli satış iadesi testlerinde kırmızı (m5, m6 öldü).

## MUTANT TABLOSU (ayrı kopya `/root/destek-ortam/birlesik-k/mut` @4d5d23ee3, diskte; dört dosya: kta2-d81, kilit4b4, kilit4b3, kilit4b2 — 57 test; kontrol koşusu 57 / 57)

| mutant | ne | UTC | İstanbul | yakalayan |
|---|---|---|---|---|
| m1 | işaret 0 → `{}` (kilitsiz iade kilitli gibi) | ÖLDÜ 53/57 | ÖLDÜ 53/57 | d81 tablo (3), birim |
| m2 | işaretsiz satış iadesi satırı silinir (taban kodu = d82'nin "işaretsiz iade kilit geçmişinden") | ÖLDÜ 54/57 | ÖLDÜ 54/57 | v2.5.1 iki testi, birim |
| m3 | işaret 1 → `{lockable:false}` (işaretli iade eskisi gibi — d79 bozulur) | ÖLDÜ 51/57 | ÖLDÜ 51/57 | d81 tablo, birim, kilit4b2 |
| m4 | işaret hiç okunmaz + işaretsiz satış satırı yok (hep kilit geçmişi) | ÖLDÜ 53/57 | ÖLDÜ 53/57 | v2.5.1, birim |
| m5 | işaret hiç okunmaz (satış iadesi hep kural dışı) | ÖLDÜ 51/57 | ÖLDÜ 51/57 | d81 tablo, birim, kilit4b2 |
| m6 | kuyruk girdisi satış iadesinin işaretini okumaz | ÖLDÜ 51/57 | ÖLDÜ 51/57 | d81 tablo, girdi testi, kilit4b2 |
| m7 | alış iadesi de kural dışı | ÖLDÜ 56/57 | ÖLDÜ 56/57 | yalnız birim testi |

Yaşayan mutant YOK (7 / 7 × iki TZ). "d82 düzeltmesi geri alınırsa" mutantı yok — d82 kodlanmadı. Denetimin çıkarılması silme olduğu için mutantı yok (görev metni). m7'yi yalnız birim testi yakalıyor — alış iadesinin işaretsiz yolu karar dışı (BİLİNEN SINIR); uçtan uca alış iadesi testi 2.5.3'e (aşağıda). Kanıt `docs/kanit/2026-12-10/birlesik-k-2/mutasyon/`.

## HIZ TABLOSU (ders 47 / 52 / 53 (a); 100 bin veri `/root/destek-ortam/temiz-100k` — her koşuda TAZE kopya, koşudan sonra silindi; özel ölçüm kilidi `flock -x -w 3600`; her ağaçtan önce 1 dk yükü ≤ 2 beklendi — altı koşunun altısı GEÇERLİ, başta 1,06–1,66)
Üç ağaç: **öncesi** = t252-s7-oncesi (476cae1d2), **taban** = t252-s7-d, **sen** = bu tur. Sıra: UTC öncesi → taban → sen; İstanbul sen → taban → öncesi. Her okuma 3 kez (medyan), "döngü en çok" = olay döngüsünde en uzun gecikme. Kilit 30.06.2026 (`force`); "açılış sonrası yazım" = uygulama kapatılıp açıldıktan sonraki ilk iki cari kaydı (kapının yolu ve süresi `integrity.stats().gate`).

| ölçüm (medyan ms) | UTC öncesi | UTC taban | UTC sen | İst. öncesi | İst. taban | İst. sen | yanıt özeti |
|---|---|---|---|---|---|---|---|
| **kilitli Mutabakat — integrity.run (tam tarama)** | 8.445 | 10.438 | **8.741** | 8.551 | 10.940 | **9.502** | AYNI (90 denetim, kod:ok listesi üçünde AYNI) |
| **kilitli Mutabakat — API (tam tarama + günlük)** | 8.909 | 9.954 | 9.758 | 8.998 | 11.548 | 10.164 | AYNI; başarısız [] |
| kilitsiz Mutabakat — API | 6.489 | 7.052 | 6.009 | 6.516 | 6.380 | 6.310 | AYNI |
| açılış sonrası 1. yazım (kapı yolu · kapı ms) | 115 (scoped · 23) | 116 (scoped · 22) | 123 (scoped · 17) | 91 (scoped · 17) | 112 (scoped · 29) | 103 (scoped · 20) | — |
| açılış sonrası 2. yazım | 108 | 106 | 106 | 89 | 104 | 94 | — |
| kilitsiz Cari Listesi | 712 | 629 | 615 | 618 | 600 | 590 | AYNI |
| kilitsiz cari kartı | 120 | 116 | 144 | 143 | 131 | 289 (örnekler 160 / 289 / 296) | taban = sen; öncesi farklı (aşağıda) |
| kilitsiz Açık Faturalar | 1.033 | 826 | 826 | 859 | 851 | 845 | AYNI |
| kilitsiz Genel Bakış | 138 | 146 | 130 | 134 | 150 | 124 | AYNI |
| kilitli Cari Listesi | 715 | 533 | 590 | 635 | 597 | 648 | AYNI |
| kilitli cari kartı | 148 | 132 | 144 | 112 | 137 | 116 | taban = sen; öncesi farklı |
| kilitli Açık Faturalar | 771 | 841 | 653 | 655 | 861 | 710 | AYNI |
| kilitli Genel Bakış | 127 | 119 | 116 | 121 | 146 | 138 | AYNI |
| kilit koyma | 7.430 | 7.794 | 7.096 | 6.229 | 8.486 | 7.413 | — |

Okuma:
- **Mutabakat tam tarama (kilitli):** taban öncesinin +24 % (UTC) / +28 % (İst.) üstündeydi (çıkarılan denetimin hesabı — 100 bin veride denetim ayrışmadığı için satır listede görünmüyordu ama hesap her taramada koşuyordu). Sende −16 % / −13 % (taban'a göre ~1,4–1,7 sn kazanç); öncesine göre +4 % (UTC) / +11 % (İst.) — ~0,3–0,95 sn kalıntı. Kalıntı bu turun kodundan DEĞİL: öncesi ↔ sen farkında `integrity.mjs`'te kalan yalnız KTA-X (`devirPosTraceOf`) ve KTA-POS2 (stok süzgeci) satırları; tarama cari / borç sırası / defter kodunu da okuyor (KTA-2, KTA-X, G1 birleşimleri). Hangi birleşimin getirdiği ölçülmedi (DOĞRULANMADI — bölme benim kapsamımda değil). BM-HIZ-D2 ('bu civarlardaysa düzeltme yapmayalım') ölçüsünde; ana oturum birleşik ağaçta yeniden ölçer.
- **Açılış sonrası ilk yazım:** üç ağaçta da kapı `scoped` (tam taramaya düşmüyor), 100–125 ms — sağlıklı dosyada denetim kapıya hiç yük bindirmiyordu; değişiklik yok.
- **Denetim listesi (kilitli sağlıklı şirket):** sen = öncesi (90 kod:ok, sıralı; başarısız boş) — iki TZ.
- **Kilitsiz dosyada eski ↔ yeni:** bütün okumaların yanıt özeti (zaman alanları hariç SHA-256) taban = sen (iki TZ). Cari kartında öncesi ↔ taban farkı s7 birleşimlerinden (taban = sen — bu turdan değil).
- **İşaretsiz kip (UTC, taban → sen, `tablo-isa.md`):** kilitli Mutabakat integrity.run taban 10.918 → sen 7.980; Cari Listesi kilitli 599 → 686, kilitsiz 718 → 744; Açık Faturalar kilitli 1.038 → 691; Genel Bakış kilitli 173 → 140. Yanıt özeti yalnız kilitli Cari Listesi'nde farklı (yukarıda: toplam satırı, beklenen).
- **Kilitli Cari Listesi sen biraz yüksek** (UTC 533 → 590, İst. 597 → 648, işaretsiz 599 → 686; +50–90 ms, üç koşuda aynı yön): işaretli veride bu turun değişen satırı çalışmıyor (işaret önce okunur), denetim çıkarması Cari Listesi'ne girmiyor — kod kaynağı görülmedi; tek örnekli koşular, ilk istek ~10 sn (soğuk) olduğu için medyan 3 örnekten. DOĞRULANMADI — ana oturum birleşik ağaçta yeniden ölçer (ders 53; BM-HIZ-D2 düzeyinde).
- **Cari kartı İstanbul sen 289 ms:** üç örnekten ikisi ~290 (ilk 160); UTC'de sen 144 / taban 116, İstanbul kilitlide sen 116 / taban 137. Kod yolu bu veride değişmiyor (100 bin verideki 4.346 satış iadesinin HEPSİ işaretli — değişen satır yalnız işaretsiz satış iadesinde çalışır); tek koşuda tutarsız → gürültü sayıldı; ana oturum birleşik ağaçta yeniden ölçer (ders 53).
- Olay döngüsü en çok: kilitten sonraki ilk Cari Listesi isteği ~9,6–11,4 sn üç ağaçta da (öncesi dahil — bu turdan değil; medyan 533–715 ms); Mutabakat API ölçümünde değerler ağaçlar arası tutarsız (0 / 8.909 / 9.622 — taramanın işçi iş parçacığına gidip gitmemesi); `integrity.run` eşzamanlı çağrı olduğu için ölçer örnek alamıyor (0 — anlamsız; süre sütunu geçerli).

## KÂHİN (taban ↔ sen)

| koşu | taban UTC | taban İstanbul | sen UTC | sen İstanbul |
|---|---|---|---|---|
| defter (`test:kahin-defter`) | 187 / 187, fark 0, 0 yakalanmayan mutasyon | 187 / 187 | 187 / 187 | 187 / 187 |
| cari (`test:kahin-cari`) | 30.099 / 30.099, fark 0, 7 bilinen sınır, 622 yapım, 0 yakalanmayan mutasyon, 136 senaryo | aynı | 30.099 / 30.099, fark 0 (BULGU 0), 7 bilinen sınır, 622 yapım, 0 yakalanmayan mutasyon, 136 senaryo | aynı |
| cari — taban ↔ sen, senaryo başına bütün program değerleri ve fark listesi (`karsilastir.py`) | — | — | 136 / 136 senaryo, **değişen program değeri 0**, değişen fark listesi 0 | **0 / 0** |

Başka değişen satır YOK. Beklenen: kâhin senaryoları API'den yazdığı için her satış iadesi işaretli (S-KTA2-1'in işaretsiz yolu kâhinde oluşmaz) ve kâhin Mutabakat satır listesini okumuyor. d82'nin 3 kaydı ve KALEM-KALAN'ın 4 kaydı iki TZ'de açık (yapım listesinde, paket adlarıyla). Kanıt `docs/kanit/2026-12-10/birlesik-k-2/kahin/`.

## KOMŞU TABLOSU (ders 10 / 58 / 60; liste `git grep` ile — `docs/kanit/2026-12-10/birlesik-k-2/komsu/komsu-liste.py` + `komsu-liste.txt`)
126 dosya: borç sırası okuyan 26, kilit ailesi (kilit* / kta2-*) 17, DERS 60 on dosya, cari okuyan 28, Mutabakat okuyan 45; 10'arlı 13 parça.

| parça | UTC | İstanbul |
|---|---|---|
| 1–13 (126 dosya) | 13 / 13 GEÇTİ — 1.397 / 1.397, 0 başarısız / iptal / atlanan | 13 / 13 GEÇTİ — 1.397 / 1.397, 0 başarısız / iptal / atlanan |
| — bunun içinde DERS 60 on dosyası: parça 5 (kta2-g1, kta2-kdv-mahsup-sonrasi, kta2-yenile-denetim + banka-210-mutabakat-araci, guvenilirlik-221-ariza / -bulgular / -goc / -rastgele / -tatbikat, mutabakat-213) ve parça 6 (mutabakat-araci-uyari-250, mutabakat-cekirdek, mutabakat-yil-donumu + 7 cari okuyan) | parça 5 GEÇTİ 66 / 66 · parça 6 GEÇTİ 109 / 109 | parça 5 GEÇTİ 66 / 66 · parça 6 GEÇTİ 109 / 109 |
| kaynak tarayıcılar (5 dosya; ders 58 — test dosyası sildiğim için) | GEÇTİ 73 / 73 | GEÇTİ 73 / 73 |
| kısa duman `node test/mutabakat/kos.mjs --islem 500 --tohumlar 2` | GEÇTİ 2 / 2 (132 sn) | GEÇTİ 2 / 2 (98 sn) |
| kısa duman `node test/guvenilirlik/kos.mjs --islem 500 --tohumlar 2` | GEÇTİ 4 / 4 (491 sn) | GEÇTİ 4 / 4 (454 sn) |

Parça listeleri: `komsu-liste.txt` satır sırasıyla 10'arlı (`komsu.sh`); her parçanın ham çıktısı `komsu/utc-<n>.out`, `komsu/eur-<n>.out`. Testlerin v2.x bölümleri etiketli ağaçta koştu (0 atlanan). Şema kapısı / geri yükleme: ortak katmana, ayara, yedeğe yazmadım — gerekmedi.

## KURU BİRLEŞİM (`git merge-tree --write-tree`, HEAD = sen)

| hedef | uç | sonuç |
|---|---|---|
| `claude/epic-thompson-w0lc2l` | 48e63c4a5 | çakışmasız (ağaç 6dec58854) |
| `origin/claude/ajan-252-birlesik-d` | 21569996d | çakışmasız (ağaç b7b33fb42) |
| `origin/claude/ajan-252-kc39` | edcaf9479 | çakışmasız (ağaç 0d0688586) |
| `origin/claude/ajan-252-sur8` | 4075481ae | çakışmasız (ağaç f969ea4c4) |

Dört birleşik ağaçta da `accounts-at-lock` / `ktb-kilit-cari` izi YOK (öbür dallar silinen denetimi yeniden anmıyor).

## CI LİSTESİ
Eklenecek e2e YOK (yeni e2e yazılmadı). Silinen `test/devir-ktb-kilit-cari.test.mjs` ci.yml'de adıyla geçmiyor (`npm test` kalıbıyla koşuyordu) — ci.yml'de değişiklik gerekmez; `test/ci-kapi-listesi` iki TZ yeşil.

## EKRAN YÜRÜYÜŞÜ İÇİN (ana oturum)
1. Kilitli şirkette (Dönem Kilidi 31.12) Genel Bakış → Mutabakat Testi: listede "Kilit Günündeki Cari Bakiyeleri" satırı YOK; öbür satırlar t252-s7-oncesi ile aynı; sağlıklı dosyada "tamam".
2. S7B1-B = C dosyası (ters sıralı Excel kartı, kilitten sonra): Mutabakat Testi kırmızı DEĞİL (önce kırmızıydı); cari tarafta ödenmiş kısım yükleme gününde (BİLİNEN SINIR, değişmedi).
3. 2.5.1 kurulumunda: taksitli satış faturası (600) + ikinci fatura SKF2 300 (vade 01.12); Dönem Kilidi 31.12; 10.01'de SKF2'ye 300 satış iadesi; 2.5.2'ye güncelle → Açık Faturalar'da SKF2 **300 açık**, Genel Bakış Gecikmiş Borç **300**, cari kartında taksit kartı **600 / 300 / 300**, bakiye **600** — 2.5.1'deki ekranla AYNI (taban 0 / 0 / 600-600-0 gösteriyordu).
4. Aynı örneği 2.5.2'de yaz (iade kilit VARKEN): SKF2 açık 0, Gecikmiş 0, kart 600 / 600 / 0 (d79 — değişmedi).
5. d82 örneği (fazla ödenmiş taksitli fatura TFP 950 / 900, kilitsizken 300 iade, sonra kilit): iade belgesi açık GÖRÜNMEZ (0), bakiye −350 — 2.5.1 ile aynı (soru 1'in yanıtına göre).

## KILAVUZ önerisi
Kılavuzda "Kilit Günündeki Cari Bakiyeleri" geçmiyor (tarandı) — değişiklik gerekmez. S-KTA2-1 için kılavuza metin önerilmez (2.5.1 davranışı sürüyor; kullanıcıya görünen yeni bir şey yok).

## KULLANICIYA SORULMALI
1. **S-D82-1 (para / kapama — ders 43).** Fazla ödenmiş (950 / 900) taksitli faturanın carisine, kilit YOKKEN yazılmış 300 TL satış iadesi; sonra kilit 31.12. Program bugün (ve 2.5.1'de, ve hiç kilit olmayan dosyada): iade belgesi açık **0**, cari bakiye **−350** (biz borçluyuz). Kâhin (yapım listesi, 3 kayıt): iade belgesi **300 açık** bekliyor — hiç kilit olmayan eşte de.
   - **A (ÖNERİ):** program kalsın — 2.5.1 ile ve kilitsiz eşiyle aynı; kâhin beklentisi bilinen fark, kâhin bakımı 2.5.3'te. Kod yok; d82'nin 3 yapım kaydı "kâhin tarafı" diye kapanır.
   - **B:** iade belgesi her durumda 300 açık görünsün — kod değişir; 2.5.1'den gelen dosyalarda kapama değişir (güncellemede açık fatura listesi değişir).
   - **C:** Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — sayılar A ile aynı; yapım kaydı açık kalır.
   - Yaygın programlarda: açık belge listesinde fazla ödemenin iadesi avans mahsubu sayılıyor mu — doğrulanmadı (belge okunmadı), dayanak yazılmadı.

## BAŞ MİMAR KARARI GEREKİYOR
1. d82'nin 3 yapım kaydı (paket "Birleşik düzeltme turu — d82 kilitsiz iade belgesi (KTA-2 gerilemesi)"): yayın adayında liste boş olmalı. Öneri: S-D82-1 = A ise kayıtlar yapım listesinden "kâhin tarafı bilinen fark" (BILINEN) sınıfına taşınır, kâhin bakımı 2.5.3; kâhin dosyalarına (test/bagimsiz/**) bu tur dokunmadı (dosya sınırı).
2. BM-D82'nin "PARA ÇEKİRDEĞİ GERİLEMESİ" hükmü yeniden yazılmalı: gerileme değil, KTA-2'den önceki 300 kilit dalının yan ürünüydü (ölçüm D82 tablosunda).

## SONRAKİ SÜRÜME (2.5.3)
- Alış iadesine yazım anı işareti (bugün kilit geçmişinden; m7 yalnız birim testiyle yakalanıyor — uçtan uca alış iadesi kilit testi de 2.5.3'e).
- Arşivdeki faturaya (devirli dosya) yazılan satış iadesinde işaret `null` — sayıya yansımıyor (devirli = devirsiz ölçüldü); işaretin yazılması D ajanının yolu, bitiş çizgisinin süzgecinden geçmiyor.
- KALEM-KALAN'ın 4 kaydı (görev metniyle zaten 2.5.3).

## KÂHİN BAKIMINA GİRDİ (2.5.3)
- d82: kâhinin iade belgesi açık kuralı (kilitsiz eşte de 300) — S-D82-1'in yanıtıyla.
- S-KTA2-1 = B: işaretsiz (2.5.1'in yazdığı) satış iadesi kural dışı; kâhin senaryoları API'den yazdığı için işaretsiz iade üretemiyor — kâhin tarafında yalnız karar cümlesi.
- Mutabakat "Kilit Günündeki Cari Bakiyeleri" çıktı (S-BITIS-1 = A (5)); kâhin bu satırı okumuyor (tarandı).

## DENENEN / DENENMEYEN / DOĞRULANMADI
DENENEN: yukarıdaki bütün tablolar — iki TZ; eski kod kırmızısı ayrı kopyada (t252-s7-d) nedeniyle okundu; v2.5.1'in gerçek koduyla üretilmiş veri (kalıcı test); devirli ↔ devirsiz araştırması; 100 bin veride hız (iki sıra, yük ≤ 2) ve işaretsiz kip; kâhin taban ↔ sen alan alan; 126 komşu dosyası + 5 kaynak tarayıcı + kısa duman; dört kuru birleşim.
DENENMEYEN (görev metni gereği): tam `npm test`, ci.yml e2e yığını, uzun mutabakat / güvenilirlik koşuları, muhasebe sürücüsü, ekran yürüyüşü (ana oturumun — adımları yukarıda), Windows (CI).
DOĞRULANMADI: (1) kilitli Mutabakat taramasında öncesi ↔ sen kalıntısı (+4 / +11 %) hangi birleşimden — bu turun kodundan değil, bölme yapılmadı; (2) kilitli Cari Listesi'nde sen +50–90 ms (üç koşu aynı yön; kod kaynağı görülmedi); (3) İstanbul cari kartı 289 ms (tek koşu). Üçü de ana oturumun birleşik ağaçtaki ölçümüne.

## Commit listesi (taban t252-s7-d = c319431b4 → uç)
Kod: f8739b40b (S-KTA2-1 = B — `obligation-queue.mjs` + test beklentisi), 3c03fec5b (denetimin çıkarılması — `integrity.mjs` + iki dosya silindi). Belge / kanıt: c4cf7cf9f, 5d4c9341d, 4d5d23ee3, 3338e9877, 9bf09c368, 845afa2a6, 1ed76ef6e, 78cebbae3, e1d8fc53d, 3122fc5b7, 4c5db34c3, 3b2d5ca49, 65f01542b, 23806694b, 994477d66, e245f50df, 096d3fc52 ve bu raporun son commit'i.
Dal ucu: bu satırı içeren commit (önceki uç c9e63ec33; son uç `git ls-remote origin claude/ajan-252-birlesik-k` ile okunur, teslim iletisinde yazılı). Zorla gönderme yok, ret yok. Çalışma ağacında izlenmeyen tek şey `node_modules` bağlantısı (commit'e girmedi).
Temizlik: ayrı kopyalar (eski, v251, mut, oncesi) `git worktree remove --force` ile, node_modules bağlantıları önce tam yolla silindi; `/root/destek-ortam/birlesik-k/tmp` silindi. Ham çıktılar `/root/destek-ortam/birlesik-k/` altında kaldı (kâhin klasörleri 68 MB — ana oturum karşılaştırma için okuyabilir).

## Ana oturumun yeniden koşacağı komutlar
Her biri `TMPDIR=… HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos <ad> -- <komut>` ile, iki TZ (`TZ=UTC`, `TZ=Europe/Istanbul`), etiketli ağaçta (git worktree — v2.5.1 etiketi görünür olmalı; etiketsiz kopyada v2.5.1 bölümleri SESSİZ atlanır):
1. Değişen / kabul testleri: `node --test test/kta2-d81-iade-bag-252.test.mjs test/s127-tek-kez-250.test.mjs test/banka-210-onarim.test.mjs test/t3hiz-esdegerlik-250.test.mjs` — beklenen 18 + 15 = 33 / 33.
2. Eski kod kırmızısı (ayrı kopya `git worktree add --detach <yer> t252-s7-d`; eski kopyaya YENİ test dosyası kopyalanır — beklenti S-KTA2-1 = B kararıyla değişti, kırmızı eski kodun kararla uyuşmamasını gösterir; yardımcı dosya değişmedi): `test/kta2-d81-iade-bag-252.test.mjs` → 15 / 18 (3 kırmızı: birim `writeLock '2026-12-31'` ≠ `{lockable:false}`; v2.5.1 iki testi `yeni` = KURAL ≠ ESKI_GIBI). S7-B1 üç dosyası tabanda 10 / 15 (beşi `party:accounts-at-lock`).
3. Kilit ailesi: `node --test test/kilit4b2-iade-mahsup-252.test.mjs test/kilit4b3-iade-kart-252.test.mjs test/kilit4b4-iade-kart-252.test.mjs test/kta2-*.test.mjs`.
4. Ders 60 on dosyası + kısa duman: `node --test test/banka-210-mutabakat-araci.test.mjs test/guvenilirlik-221-*.test.mjs test/mutabakat-213.test.mjs test/mutabakat-araci-uyari-250.test.mjs test/mutabakat-cekirdek.test.mjs test/mutabakat-yil-donumu.test.mjs`; `node test/mutabakat/kos.mjs --islem 500 --tohumlar 2`; `node test/guvenilirlik/kos.mjs --islem 500 --tohumlar 2`.
5. Kaynak tarayıcılar: `node --test test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs` (73 / 73).
6. Kâhin: `npm run test:kahin-cari`, `npm run test:kahin-defter` (cari 30.099 / 30.099, yapımda d82 3 + KALEM-KALAN 4; defter 187 / 187).
7. Mutasyon: `bash docs/kanit/2026-12-10/birlesik-k-2/mutasyon/mut.sh <TZ> m1-… m7-…` (betik kopya yolunu `/root/destek-ortam/birlesik-k/mut` olarak bekler — kopya silindi, yeniden: `git worktree add --detach /root/destek-ortam/birlesik-k/mut <uç>` + node_modules bağlantısı; `mutant.py` ve `kos.sh` `/root/destek-ortam/birlesik-k/` altında).
8. Hız: `bash docs/kanit/2026-12-10/birlesik-k-2/hiz/hiz.sh <TZ> "<sıra>" <etiket>` (kopyalar `/root/destek-ortam/birlesik-k/{oncesi,eski}` — `git worktree add --detach … t252-s7-oncesi` / `t252-s7-d`).
9. İz taraması: `git grep -n -I -e 'accounts-at-lock' -e 'ktb-kilit-cari' -e 'Kilit Günündeki Cari' -- server client test tools .github package.json` → boş.
