# kb1b — Cari kâhini bakımı 42 (2.5.3) — rapor

ANA YANIT HAZIR: 7318c5da0 (09:51 UTC) — başlangıç ~09:13 UTC, ~98 dk (hedef ≤ 90 dk; aşımın nedeni: ölçüm kilidi 09:18–~09:37 UTC başka
bir sürecin özel kilidindeydi, zincir 09:28'de kuyruğa girip kilit boşalınca koştu).

SÜREN KOŞU: yok (bütün koşular bitti; TAM mutasyon ORTAM YÜKÜ yüzünden başlatılmadı — DENENMEYEN'de).

## Sonuç (kısa)

Beş kararın (KS41-1 B, KS41-2 B, KS41-3 A, KS41-4 A, KS41-5 A) dördü kâhinde TEK okumayla değere çevrildi; bakım 41'in KS41-1 iki dünyası,
1.6 Toplam SUS'u ve kendi kart 'Fazlasını Avans Yaz' / Kartı Kapat / Düzenle SUS'ları kalktı. Kararların söylemediği üç dar alt hâl (kart
dışı pay varken görünen Kalan ↔ 2.5.1 sınırı, 'Fazlasını Avans Yaz'lı aşanın ölçüsü, Kartı Kapat → Yeniden Aç görmüş kart) iki okumalı
olduğu için SUS + KULLANICIYA SORULMALI KS42-1 / 2 / 3 oldu. Öz test iki saat diliminde 21416 / 21416 geçti; yeni mutantlar 482, 483, 484,
486, 487, 488, 489, 490 ve şık C (443) iki saat diliminde 9 / 9 değerle yakalandı; bakım 41 kâhini yeni / değişen 16 senaryonun 16'sında
kırmızı (iki TZ; nedenler beklenen). Yeni dil adımı / alanı yok; muhasebe kâhini ve rastgele üretici dokunulmadı.

## Madde madde yorum (kb1b-kararlar.md §1–§4)

Ayrıntı ve dayanaklar `test/bagimsiz/cari/KARARLAR.md` §54 (Y42-1 … Y42-8), KODDAN ÖNCE ayrı commit'te (c1c150803).

- **1.1 KS41-1 = B — TEK OKUMA.** Kilit VARKEN yazılmış taksitli fatura iadesinin, faturanın kilit günündeki açığını ve kaydın taksitlerini
  aşan artanı carinin AVANSI: iade belgesi açık 0; aynı gün tek kuyruk sırasıyla açık borçlara dağılır (kilitsiz hâlin S-D82-1 = A /
  Y41-4 yoluyla aynı). Kilit kalkınca gösterim DEĞİŞMEZ (kilit kalkmış hâl zaten S234 'fazla'sını avans yazıyordu), kilit yeniden konunca
  da avans. Bakım 41'in iki okuma dünyası (KS41-1) KALKTI. Taksitsiz faturanın açığını aşan iade (C13.4 (10)) DEĞİŞMEDİ.
- **1.2 KS41-2 = B — TEK OKUMA (ana sınıf), İKİ alt sınıfta İKİ OKUMA.** Kapsayan Mevcut Borç kartı küçülmez (Toplam 900) AYNEN; kilit
  faturayı HÂLÂ kapsarken karttan Taksit Tahsilatının sınırı kartın GÖRÜNEN Kalan'ı (iadenin kapattığı dahil): aşan → 'Kalanı Aşan
  Tutar', yanıtsız RET, satır yok; eşit → KABUL; bir kuruş fazla → RET. Bakım 41'in sınırı (kart tutarı − karttan alınan) bu sınıfta
  geçersiz. Alt hâller: (a) Kalan'ı yalnız karttan alınan para + sınıfın iadesi düşürmüşse görünen Kalan = "2.5.1'deki gibi" sınır → TEK;
  (b) kart seçilmeden alınan paranın S50 payı da düşürmüşse iki sayı ayrışır → tutar ARALARINDAYSA İKİ OKUMA → SUS + KS42-1; (c)
  'Fazlasını Avans Yaz'lı aşan tutar → adım KABUL (iki okumada da), fazlanın ÖLÇÜSÜ iki okumalı → carinin kuyruğu SUS (bakiye / Kasa /
  adım durumu değerle) + KS42-2; (d) kilit KALKTIKTAN sonra: kart küçülür, S118 B + S165 A AYNEN (sorunun konusu değil; tek okuma, kural değişmedi).
- **1.3 KS41-3 = A — TEK OKUMA.** Kilitsiz iadenin küçültmesi açık kalanı aşarsa ödenmiş taksit kartta kalır: kendi kart Toplam'ı DEĞERLE
  (S234'ün küçülttüğü plan); aşan kısım avans (Y41-4 AYNEN). 'Taksitte' SUS AYNEN. **1.6 sınıfında kalan alt hâl: YOK** — S234 yalnız AÇIK
  kısmı küçültür, ödenmiş kısım her alt hâlde (bağsız tahsilatla, kendi kart tahsilatıyla, kısmen ödenmiş taksit, kilit faturadan önce,
  birden çok iade) kartta kalır; Toplam tek sayı.
- **1.4 KS41-4 = A — dilde VAR, TEK OKUMA.** `kart_tahsilat {fatura, fazlasiniAvansYaz: true}` S118 B AYNEN: kartın kendi kalanı kadarı
  kartı kapatır, artanı avans (tek kuyruk sırasıyla açık borçlara). Bakım 41'in SUS'u kalktı.
- **1.5 KS41-5 = A — dilde VAR.** (a) Kartı Kapat görmüş (Yeniden Aç görmemiş) kendi karta Taksit Tahsilatı RET (seçenekle de RET), satır
  yok; (b) Düzenle ile yeniden kurulmuş kendi kartta sınır düzenlenmiş plan tutarı — TEK OKUMA; (c) Kartı Kapat → Yeniden Aç görmüş kart:
  "Kartı Kapat görmüş karta girilemez" ↔ "(kart kapalı)" — İKİ OKUMA → SUS AYNEN + KS42-3 (uç); (ç) Düzenle'nin kendi kartı tanımsız
  kolları (SK-47 / 49 / 51) SUS AYNEN.
- §2: G3 tam dökümü, TAM mutasyon (UTC, parçalı), bakım 41'in tamamlayıcı taraması — aşağıda. §3: muhasebe kâhini okunmadı / yazılmadı;
  rastgele üretici DEĞİŞMEDİ. §4: yeni dil adımı / alanı YOK.

### Okuma tek / iki — gerekçe

- Tek: 1.1 (şık B'nin cümlesi hem kilitli hem kilit kalkmış hâli söylüyor), 1.2 ana sınıf ve (a) / (d), 1.3 (S234 tanımı alt hâlleri tek
  sayıya indiriyor), 1.4, 1.5 (a) / (b).
- İki: 1.2 (b) — şıkkın sözü "görünen Kalan" ile gerekçesi "K8 — 2.5.1'deki gibi" (2.5.1'de S165 A: kart dışı pay sınırı küçültmez) yalnız
  kart dışı pay varken ayrışır; 1.2 (c) — "aşan RET" cümlesi seçenekli adımı söylemiyor; S118 B kabul eder ama fazlanın ölçüsü (görünen
  Kalan'a göre ↔ tek kuyruk bağ sırasına göre) iade belgesi açığını / taksit Ödenen'ini / avansı ayrıştırır; 1.5 (c) — şıkkın cümlesi ile
  parantezi Yeniden Aç görmüş kartta ayrışır.

## SÜRÜCÜ İÇİN

- Yeni alan / adım YOK; var olan alanların ANLAMI değişmedi. Değişen yalnız sonuç:
  - `kN:fatura:<iade>:acik` / `gosterilen`: kilit varken yazılmış taksitli iadenin artanı için 0 (bakım 41'de SUS).
  - `adim:<id>:durum` — `kart_tahsilat {kayit}` (Mevcut Borç kartı) kilit faturayı kapsarken GÖRÜNEN Kalan'a göre ok / ret (bakım 41'de
    kart tutarı − karttan alınan).
  - `kN:kart:fatura:<F>:toplam`: kilitsiz iade küçültmesi açık kalanı aşınca DEĞERLE (bakım 41'de SUS).
  - `kart_tahsilat {cari, fatura, fazlasiniAvansYaz: true}` kendi kartında KABUL, carinin anahtarları değerle (bakım 41'de SUS).
  - `kart_tahsilat {cari, fatura}` Kartı Kapat görmüş kendi karta RET; Düzenle görmüş kartta sınır düzenlenmiş plan.
- Kâhinin susacağı yeni yer: KS42-1 (belirsiz metni "KULLANICIYA SORULMALI KS42-1"), KS42-2, KS42-3 — sürücü bu anahtarlarda programın
  ne gösterdiğini yalnız RAPORLAR, karşılaştırmaz.

## SUS'tan çıkan / SUS'a dönen anahtarlar — TAM liste

Kaynak: G3 dökümü `docs/kanit/2026-12-12/kb1b-g3.log` (bakım 41 kâhini ↔ bakım 42 kâhini, aynı girdi). Fark YALNIZ 2.5.0 kipinde; 2.4.4 / 2.4.5 /
2.4.6 / 2.4.9 kiplerinde 0 fark.

**SUS'tan ÇIKAN (bakım 41'de anahtar yok + belirsiz satırı → bakım 42'de değer):**

| Karar | Anahtar sınıfı | Var olan elle senaryolar | Rastgele k40 (tohum 1–20) |
|---|---|---|---|
| 1.1 Y42-1 | `kN:fatura:<kilitli taksitli iade>:acik` / `gosterilen` / `liste:gosterilen` → 0 | d82 SIR; k40-05 / 06 / 07 / 08 ILB3 | k1 49 · k2 10 · k2b 6 · k3 32 (her biri × 3 anahtar), hepsi 0 |
| 1.3 Y42-3 | `kN:kart:fatura:<F>:toplam` → S234 küçülmüş plan | d82 TFP 90000; k40-02 / 03 / 04 FAB2 / FAB3 30000 | KF2 40000, KF4 / KF7 / KF8 / KF12 20000, KF11 10000 (k1 / k2 / k2b / k3) |
| 1.4 Y42-4 | `kart_tahsilat {fatura, fazlasiniAvansYaz}` carisinin kuyruğu (gecikmiş, fatura açıkları, kendi kart Kalan) | — (yeni k42-05: 45 anahtar) | — (üretici seçenek kurmuyor) |
| 1.5 Y42-5 (b) | Düzenle görmüş kendi kartın carisi (gecikmiş, kendi kart Kalan) | — (yeni k42-06) | — |

Kalkan belirsiz satırları (BELİRSİZ−): KS41-1 (d82, k40-05 … 08, rastgele 19), '1.6 — kendi kart Toplam gösterimi' (d82, k40-02 … 04, rastgele 22),
§35 Y23-6 (i) 'Taksitte' (k40-16 / 17 — kt-M2 artık RET, kart açık; FM `taksitte` true değerle), §53 Y41-2 (c) kendi kart SUS'ları (k42-05 / 06).

**DEĞER ↔ DEĞER (var olan senaryolarda):** yalnız k40-16 / k40-17 (1.2 — kt-M2 ok → ret ve onun zinciri: M bakiye −10000 → 60000, gecikmiş
0 → 30000 / 60000, FM açık / kartta 0 → 60000, IM açık / gösterilen 10000 → 0, KM Kalan 0 → 60000, KM Ödenen 70000 → 0, taksit Ödenen'leri → 0,
Kasa / Kasa raporu / mizan 100 −70000, mizan 120 +70000). Rastgele bölümde DEĞER farkı 0.

**SUS'a DÖNEN (bakım 41'de değer → bakım 42'de SUS):** var olan senaryolarda **0**; rastgele bölümde **0**. Yalnız yeni k42-03'te (36 anahtar,
bilerek): M4 (KS42-1), M5 (KS42-2), K4 (KS42-3). DİKKAT (ana oturum için): bakım 41 kâhini Kartı Kapat → Yeniden Aç görmüş kendi karta Taksit
Tahsilatını DEĞERLE okuyordu (SUS koşulu yalnız 'şu an kapalı'ydı; reopen sonrası normal sınır S165 A). Bakım 42 bu hâli KS42-3 ile SUS'a
aldı (§54 Y42-5 (c): şıkkın "Kartı Kapat görmüş" sözü ↔ "(kart kapalı)" parantezi). KS42-3'ün önerisi (A) bakım 41'in değeriyle aynı; kullanıcı A
derse SUS kalkar, sayı bakım 41'deki gibi.

## Yeni / değişen senaryolar ve DERS 59 tablosu

Yeni: k42-01 … k42-06 (elle, kâhin koşulmadan; üretici `/root/destek-ortam/kb1b/uret/senaryo42.py` yalnız JSON yazdı, beklenen sayılar
KARARLAR §54 'Elle sayılar'dan). Değişen elle tablolar: k40-02 / 03 / 04 (FAB2 / FAB3 Toplam SUS → 30000), k40-05 … k40-08 (ILB3 açık
SUS → 0), k40-16 / k40-17 (kt-M2 ok → ret, M bakiye 60000, KM Kalan 60000), d82 (SIR açık / gösterilen SUS → 0, TFP Toplam → 90000).
Toplam yeni + değişen = 16 senaryo dosyası.

| Test | Beklenen sayı (kuruş) | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| k42-01 LB3 / LB4 (KS41-1 B, kilit kalkar / yeniden) | ILB3 açık 0 (k1, k2, k3); LB3 bakiye −10000, gecikmiş 0; LB4 DLB4a 0, DLB4b 20000, gecikmiş 20000; Kasa 60000 | 482 (A: belgede 10000), 483 (kilit kalkınca belgeye — k2), avansı en yeni borçtan dağıtan (DLB4a / b), 461 (artanı düşen) | LB4'te artan tamamen harcandığı için A ile B aynı — LB3 ayırır |
| k42-02 M1 / M2 / M3 (KS41-2 B sınırı) | M1 700 ret, M2 600 ok, M3 600,01 ret; M1 / M3 bakiye 60000, gecikmiş 30000, KM Toplam 90000, Kalan 60000; M2 bakiye 0; Kasa 60000 | 484 (bakım 41 sınırı 900 → M1 kabul), 443 (şık C, kart küçülür → Toplam 60000), 486 (eşit RET), '>' ↔ '≥' karışması (M3) | yok |
| k42-03 M4 / M5 / K4 (KS42-1 / 2 / 3) | elleBelirsiz KS42-1 KM4, KS42-2 KM5, KS42-3 FK4; M5 bakiye −10000, adım ok | SUS'u sessizce atlayan / bir okumayı seçen kod (elleYok anahtarları değer üretirse kırmızı) | SUS kuralının mutantı yok |
| k42-04 AB2 / AB4 / AB5 (KS41-3 A) | Toplam AB2 30000, AB4 15000, AB5 30000; bakiye AB2 70000, AB4 85000; Kasa 75000 | 487 (şık B: Toplam 0), 466 (fazlayı kartta borç bırakan), 475 (fazlayı belgede açık) | bakiye / gecikmiş A ile B'de aynı — yalnız Toplam ayırır |
| k42-05 E / E2 (KS41-4 A) | E bakiye 60000, DE 60000, FE Toplam 60000 Kalan 0; E2 DE2a 0, DE2b 90000; Kasa 200000 | 488 (şık B: Kalan −40000, DE 100000), bakım 41'in seçeneksiz ret yolu, avansı en yeni borçtan dağıtan (E2) | 478 (sınırı yok sayan) — seçenekli adımda kabul iki yolda aynı; k41-06 tutar |
| k42-06 K1 / K2 / K3 (KS41-5 A) | K1 iki adım ret, bakiye 90000; K2 700 ret, 600 ok; K3 1000 ok, bakiye 20000, Kalan 20000; Kasa 160000 | 489 (kapalı karta kabul), 490 (şık B: ilk tutar 900 sınırı — K2 ve K3'te iki yönde) | yok |
| k40-02 … 04, k40-05 … 08, k40-16 / 17, d82 (değişen) | yukarıdaki değerler | 482 / 483 / 484 / 487 / 443 | — |

## Mutantlar

479 / 480 KALKTI (ikisi de artık kural). Kanıt `docs/kanit/2026-12-12/kb1b-yeni-mutant-utc.log` / `-ist.log` (136 elle senaryo, her mutant
ayrı; çıktılar iki TZ'de satır satır AYNI) + öz testin mutasyon bölümü (`kb1b-oz-test-*.log`).

| Mutant | Ters kural | UTC | İstanbul | Yakalayan elle senaryo (ilk anahtar) |
|---|---|---|---|---|
| 482 | Y42-1 (şık A — belgede açık) | YAKALANDI (6) | YAKALANDI (6) | d82 SIR açık 0 → 30000; k40-05 … 07 ILB3 0 → 10000; k42-01 |
| 483 | Y42-1 (kilit kalkınca belgeye) | YAKALANDI (1) | YAKALANDI (1) | k42-01 k2 ILB3 0 → 10000 |
| 484 | Y42-2 (bakım 41 sınırı) | YAKALANDI (4) | YAKALANDI (4) | k40-16 / 17 kt-M2 ret → ok; k42-02 M1 / M3; k42-03 SUS kayboluyor |
| 443 | Y42-2 şık C (kart küçülür) | YAKALANDI (24) | YAKALANDI (24) | d71 KIK Toplam 90000 → 60000; d79; d80; k40-05 FLK* … |
| 486 | Y42-2 sınır kenarı (eşit RET) | YAKALANDI (1) | YAKALANDI (1) | k42-02 t-M2 ok → ret |
| 487 | Y42-3 (şık B — kart kesilir) | YAKALANDI (5) | YAKALANDI (5) | d82 TFP 90000 → 60000; k40-02 … 04 FAB2 / FAB3 30000 → 0; k42-04 |
| 488 | Y42-4 (şık B — tamamı karta) | YAKALANDI (1) | YAKALANDI (1) | k42-05 FE açık 0 → −40000, DE 60000 → 100000 |
| 489 | Y42-5 (a) (kapalı karta kabul) | YAKALANDI (1) | YAKALANDI (1) | k42-06 t-K1 / t-K1b ret → ok, Kasa 160000 → 290000 |
| 490 | Y42-5 (b) (şık B — ilk tutar) | YAKALANDI (1) | YAKALANDI (1) | k42-06 t-K2 ret → ok, t-K2b ok → ret, t-K3 ok → ret |

(Öz testin kendi sayımı 443 için 23 elle senaryo — kip kümesi farkı; yakalama hükmü aynı.)

Öz testin mutasyon bölümü (iki TZ, elle senaryolar): 279 mutant satırının hepsi YAKALANDI (YAKALANMADI satırı 0). Taban (bakım 41) öz testi
aynı makinede TZ=UTC 21213 / 21213; bakım 42 öz testi 21416 / 21416 (UTC ve İstanbul).

**TAM mutasyon (girdi §2, yalnız UTC, parçalı) + bakım 41'in tamamlayıcı taraması: KOŞULMADI** — araç hazır ve gönderildi
(`docs/kanit/2026-12-12/kb1b-tam-mutasyon.py`: 445 mutantın tamamı, elle + öz testin rastgele kümeleri, koşucunun kip kuralı; yakalanmayanda her
senaryo × beş kip). Neden: 09:55–10:32 UTC boyunca yük 4,6–7,2 / 4 çekirdek (başka ajanların muhasebe mutasyonu ve node testleri); kural "yük > 4
ise yeni yük başlatılmaz" — ~37 dk beklendi, düşmedi. Ana oturum yük düşünce koşar (komut aşağıda; dört parça, her biri ≤ 30 dk beklenir).

Geliştirme sırasında (tek senaryo, kilitsiz, UTC — kanıt değil): 482 kırmızı (k42-01 k1 / k3 ILB3 10000), 483 kırmızı (k2 ILB3 10000), 484
kırmızı (k42-02 M1 / M3 ok; k42-03 SUS kayboluyor), 443 kırmızı (KM Toplam 60000; FLB3 Toplam 30000), 486 kırmızı (M2 ret), 487 kırmızı
(Toplam 0 × 3), 488 kırmızı (FE Kalan −40000, DE 100000, DE2a 30000), 489 kırmızı (K1 ok, Kasa 290000), 490 kırmızı (K2 700 ok / 600 ret;
K3 ret, bakiye 120000) — nedenler beklenen.

## Eski kâhin kırmızısı

Bakım 41 kâhini (`git archive 36a812c1d` → `/root/destek-ortam/kb1b/eski`), senaryo başına AYRI süreç, iki TZ: **16 / 16 kırmızı**
(koşulan = yeni 6 + değişen 10). Kanıt `docs/kanit/2026-12-12/kb1b-eski-kirmizi-utc.log` / `-ist.log` (iki TZ satır satır aynı).

| Senaryo | Neden (eski kâhinde) |
|---|---|
| d82 | SIR açık / gösterilen SUS; TFP Toplam SUS (1.1 / 1.3) |
| k40-02 / 03 / 04 | FAB2 / FAB3 Toplam SUS (1.3) |
| k40-05 / 06 / 07 / 08 | ILB3 açık SUS (1.1) |
| k40-16 / 17 | kt-M2 ok (elle ret), M bakiye −10000 (elle 60000), gecikmiş 0, KM Kalan 0 (1.2) |
| k42-01 | k1 / k3 ILB3 açık SUS (k2 — kilit kalkmış — iki kâhinde aynı, beklenen) |
| k42-02 | t-M1 / t-M3 ok (elle ret), M1 bakiye −10000, M3 −1, Kasa 190001 (elle 60000) |
| k42-03 | eski kâhin KS42 alt hâllerinde değer yazıyor (7 anahtar), KS42-1 / 2 / 3 belirsiz satırı yok |
| k42-04 | FAB2 / FAB4 / FAB5 Toplam SUS (1.3) |
| k42-05 | E / E2 cari kuyruğu SUS (9 anahtar; 1.4) |
| k42-06 | t-K1 / t-K1b ok (elle ret), K1 bakiye −40000, Kasa 290000; K2 / K3 kuyruğu SUS (1.5) |

## G3 özeti

Taban bakım 41 (36a812c1d), 234 senaryo (190 elle + 44 rastgele: s1 1–8, ux18 1–3, m2 1–3, c5c 1–5, m28 1–5, k40 1–20) × 5 kip = 1170 koşu.
Fark: 35 senaryo, hepsi 2.5.0 kipinde (16 değişen / yeni elle + rastgele k40'ın 19 tohumu). Sınıf: DEĞER 71 · ÇIKAN 406 · DÖNEN 36 · ETİKET 4 ·
BELİRSİZ+ 8 · BELİRSİZ− 68 · ÇÖKÜŞ 0. DÖNEN ve BELİRSİZ+ yalnız yeni k42-03 / 05 / 06'da. **Beklenmeyen fark: 0** (her fark §54 sınıflarından
birine ya da onun zincirine düşüyor — tablo yukarıda). Kanıt aracı bu döküm için 'BELİRSİZ (özet satırı tanınmadı)' hükmü yazdı: araç TAP özet
satırı basmayan döküm aracı (çıkış 0); döküm elle okundu.

## KULLANICIYA SORULMALI

1. **KS42-1 — Kapsayan Mevcut Borç kartında, kart seçilmeden alınan paranın karta düşen payı varken Taksit Tahsilatı sınırı.**
   Örnek (k42-03 M4): satış F 900 (3 × 300), Mevcut Borç kartı 900, Dönem Kilidi 31.12; 05.01 kart seçilmeden 100 tahsilat (kartın 1.
   taksitine düşer); 10.01 F'ye 300 iade (kilit varken; kart küçülmez). Kartın görünen Kalan'ı 900 − 100 − 300 = **500**; "2.5.1'deki gibi"
   sınır (kart dışı pay sınırı küçültmez) 900 − 300 = **600**. 20.01 karttan 550 Taksit Tahsilatı:
   - A) Görünen Kalan sınırdır (500) → 550 'Kalanı Aşan Tutar', RET; bakiye 500.
   - B) Kart dışı pay sınırı küçültmez (600) → 550 KABUL; bakiye −50 (50 avans).
   - C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — kâhin susar.
   ÖNERİ: A (kullanıcının KS41-2'de seçtiği "görünen Kalan" cümlesi; ekranda görünen sayıyla tutarlı). Yaygın programlarda nasıl: okunmadı.
2. **KS42-2 — Aynı sınıfta 'Fazlasını Avans Yaz'lı aşan tutarda fazlanın ölçüsü.** Örnek (k42-03 M5): kart 900, iade 300 (görünen Kalan
   600), karttan 700 'Fazlasını Avans Yaz':
   - A) Fazla = tutar − görünen Kalan = 100 avans; kart 600 tahsilatla kapanır, iade kartta kalır; iade belgesi açık 0.
   - B) Tek kuyruk bağ sırası: 700 kartın taksitlerine önce (kart dolar, Ödenen 700), iadenin karta sığmayan 100'ü iade belgesinde açık.
   - C) Uç durum böyle kalsın (BİLİNEN SINIR).
   Bakiye (−100), Kasa, kart Kalan iki yolda AYNI; ayrışan iade belgesi açığı, taksit Ödenen'i, avans. ÖNERİ: A (KS41-1 B ile tutarlı: kilitli
   iadenin artanı avans, belgede açık yok). Yaygın programlarda nasıl: okunmadı.
3. **KS42-3 — Kartı Kapat görmüş, sonra Yeniden Aç ile açılmış kendi karta Taksit Tahsilatı (uç).**
   - A) Kart artık açık → normal sınırla KABUL (S165 A).
   - B) Kartı Kapat görmüş karta hiç girilemez → RET.
   - C) Uç durum böyle kalsın (BİLİNEN SINIR) — kâhin susar.
   ÖNERİ: A (şıkkın parantezi "(kart kapalı)" nedeni söylüyor; yeniden açılmış kartta neden kalkar). Yaygın programlarda nasıl: okunmadı.

## BAŞ MİMAR KARARI GEREKİYOR

- 1.3 ile Y41-1 (d) arasındaki komşuluk: KS41-3 A "ödenmiş taksit kartta kalır" kilit YOKKEN yazılan iade için; kilit sonradan KALKMIŞ
  hâlde (Y41-1 (d), bakım 41 kararı) kayıttan küçülme ödenmiş taksiti karttan çıkarabiliyor (k41-08 Toplam 0). Kâhin Y41-1 (d)'yi AYNEN
  tuttu (soru kapsamı dışı; öz testin Y40-3 değişmezi bu iki değeri 'değer ↔ değer' kabul eder). İki hâlin aynı olması isteniyorsa kullanıcıya
  sorulmalı (para kuralı — ders 43); kâhinde kodlanmadı.

## SONRAKİ SÜRÜME

- Rastgele üreticiye 1.2 sınıfı (kapsayan kart + kilitli iade + karttan Taksit Tahsilatı) ile 1.4 / 1.5 adımlarını kurmak (bu bakımda üretici
  değişmedi — girdi §3; sınıflar yalnız elle senaryolarla denetli). Programın davranışını değiştirmez → 20.11 kuralı.
- G3 döküm aracının TAP özet satırı basması (kanıt aracı 'BELİRSİZ — özet tanınmadı' yazdı; döküm elle okundu).

## DOĞRULANMADI

- Program ile karşılaştırma (sürücü) bu bakımda koşulmadı — ana oturumun işi (`npm run test:kahin-cari`).
- 1.2'nin "görünen Kalan"ının programdaki tanımı (kart ekranındaki Kalan, iadenin kapattığı dahil mi) kâhinde şıkkın sözünden okundu; program
  görmeden doğrulanamaz — sürücü k42-02 / k40-16 / k40-17'de ayrışırsa önce bu tanım okunmalı.
- Yaygın programların (Mikro, Netsis, Logo, Akınsoft) bu hâllerdeki davranışı: okunmadı.

## DENENMEYEN

- TAM mutasyon (UTC, parçalı) ve tamamlayıcı tarama — ortam yükü (yukarıda); öz testin mutasyon bölümü (279 mutant, iki TZ) yeşil.
- KS42-1 / KS42-2 / KS42-3 alt hâlleri (SUS — sorulana kadar programla karşılaştırılmaz).
- Rastgele bölümde 1.2 / 1.4 / 1.5 sınıfları (üretici kurmuyor).
- Muhasebe kâhini (girdi §3); devirli dosya (Y41-3 AYNEN).
- Ders 58 kaynak tarayan testler ve komşu listesi — ana oturum (aşağıda).

## Commit listesi

- c1c150803 İş 0 — §54 kural başına yorum (KODDAN ÖNCE)
- 623fe6cd7 model + senaryolar + mutantlar + öz test
- 16e4cf099 kanıt araçları (eski kâhin kırmızısı, yeni mutantlar)
- 3ba568786 rapor taslağı + G3 döküm aracı
- 7318c5da0 Kanıt: ana yanıt (öz test, yeni mutantlar, eski kâhin kırmızısı; iki TZ)
- e914bbee2 rapor: ANA YANIT HAZIR
- 81e517454 Kanıt: G3
- 89ea4187e tam mutasyon aracı (parçalı, tamamlayıcı taramalı)
- 29e0d4cee rapor: G3 özeti, SUS'tan çıkan / dönen
- 70bdaaa9f KARARLAR §54 kod sırasında netleşen + DENENMEYEN / BİLİNEN SINIRLAR (İş 7)
- (son) rapor son hâli — tam liste `git log --oneline 36a812c1d..origin/claude/ajan-253-kb1b`

## Komşu listesi (ana oturum koşar; `git grep -l "bagimsiz/cari"`)

package.json (`test:kahin-cari`), .github/workflows/ci.yml, .github/workflows/uzun-dogrulama.yml, tools/kanit.mjs,
test/yapim-asamasi-kapisi.test.mjs, test/izt-izleyen-tur-250.test.mjs, test/supheli-degersiz-s264-250.test.mjs,
test/supheli-degersiz-siniri-m2-251.test.mjs, test/mutabakat/motor.mjs, test/fixtures/kilit3-zincir.mjs, test/fixtures/m2-degersiz-senaryo.mjs,
test/r2-249/komsu-zincir.sh, test/bagimsiz/mobil-yazma/ (kahin.py, kahin_test.py, senaryolar.py). Ders 58: yeni kanıt araçları
(docs/kanit/2026-12-12/kb1b-*.py) → kaynak tarayan testler test/lisans-servisi-izolasyonu, test/platform-tasinabilirlik, test/yazim-duzeni,
test/ci-kapi-listesi, test/kanit-araci komşu (ana oturum koşar). Ders 60 (para çekirdeği değil, kâhin bakımı; yine de) `npm run test:kahin-cari`
programla karşılaştırma — ana oturum.

## Ana oturumun yeniden koşacağı komutlar

```
cd <ağaç> && for tz in UTC Europe/Istanbul; do TZ=$tz python3 -I -B test/bagimsiz/cari/oz-test.py; done
TZ=UTC python3 -I -B docs/kanit/2026-12-12/kb1b-yeni-mutant.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar 482 483 484 443 486 487 488 489 490
git archive 36a812c1d test/bagimsiz/cari | tar -x -C <eski kopya>
TZ=UTC python3 -I -B docs/kanit/2026-12-12/kb1b-eski-kirmizi.py <eski kopya>/test/bagimsiz/cari/model.py $(git diff --name-only 36a812c1d HEAD -- test/bagimsiz/cari/senaryolar)
python3 -I -B docs/kanit/2026-12-12/kb1b-g3.py <eski kopya>/test/bagimsiz/cari/model.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py
for p in 1 2 3 4; do TZ=UTC bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1800 node tools/kanit.mjs kos kb1b-tam-mutasyon-utc-p$p -- python3 -I -B docs/kanit/2026-12-12/kb1b-tam-mutasyon.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py $p 4; done
```

## Okunan dosyalar (ders 5 beyanı)

kb1b-istem.txt, kb1b-kararlar.md, test/bagimsiz/cari/ (KARARLAR.md, model.py, oz-test.py, uretici.py, senaryolar/, kos.mjs yalnız eşleme
için — KOŞULMADI), test/bagimsiz/SENARYO-DILI.md, /root/destek-ortam/yuk-kilit.sh. KURAL KAYMASI (açıkça): `tools/kanit.mjs`'in yalnız
kullanım başlığı (ilk ~40 satır) kullanım biçimini görmek için okundu — istem yalnız ÇALIŞTIRILMASINA izin veriyordu; kâhin kodu buna göre
değişmedi (araç programın para kuralı içermiyor). `git grep -l` çıktısı yalnız dosya ADLARI (komşu listesi için), içerik okunmadı.
