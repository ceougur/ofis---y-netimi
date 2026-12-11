# CARİ KÂHİNİ BAKIMI 40 — rapor

## Sonuç
Kâhin, karar girdisinin 1.1–1.7 ve §2 maddeleriyle bakımdan geçti. Önce kural yorumu yazıldı (KARARLAR §52 Y40-1 … Y40-10, c8922117a), kod ondan sonra geldi. Ç7b açıldı: parası geri verilen iadede kart değişmiyor; tam iadede gösterilen ve kartta tutar 0. Kilitten sonra kilitli döneme düşen taksitli faturaya yazılan iade faturanın KENDİ kartının açık taksitlerini kapatıyor; artanı en eski borca gidiyor. Kilit kalkınca ya da geri alınınca kart küçülüyor; yeniden konunca aynı taksitlere geri büyüyor. Kilitli hâlde kartın kendi hesabı 2.5.1'deki gibi. S-DKUD4586E-1 = B sınıfı BİLİNEN SINIF diye SUS.
Elle beklenenlerle 24 yeni senaryo yazıldı (k40-01 … k40-24); d71, d80 ve d82'nin elle tabloları değişti.
Öz test bütün mutantları kapsıyor. Son hâli TZ=UTC'de geçti: 20923/20923, çıkış 0, tek parça 6,6 dk. Bu, tam mutasyonun UTC koşusu. TZ=Europe/Istanbul'da §15'ten önceki hâli 19135/19135 geçti; son hâlin İstanbul tam koşusu ana oturumda. Son hâlde yeni giren parçalar (yeni mutantlar, k40-24, rastgele §15) İstanbul'da ayrıca koşuldu.
Yeni mutantlar 459–469 iki TZ'de 11/11 yakalandı; yaşayan mutant yok. Eski kâhin yeni ve değişen 27 senaryonun hepsinde iki TZ'de kırmızı. G3'te 338 koşuda beklenmeyen fark çıkmadı.
Rastgele k40 bölümü (20 tohum × 60 işlem) iki TZ'de 1764/1764 geçti. 9 tohumda "1.6 ADAYI" görüldü: iadeden SONRA yazılmış bağsız tahsilat varken kilit kalkınca kartın Toplam'ı (ve Mevcut Borç'ta 'Taksitte') "yazıldığı an" okumasıyla "kalktığı an" okuması arasında farklı. Bakiye, gecikmiş, Kalan ve fatura açığı iki okumada aynı; k40-24 ve mutant 469 bu farkı sabitliyor, sınıflama ana oturumda.
KULLANICIYA SORULMALI madde yok. İki BAŞ MİMAR KARARI GEREKİYOR maddesi var.

## Madde madde yorum (girdi 1.1–1.7, §2) — kural metni `test/bagimsiz/cari/KARARLAR.md` §52 Y40-1 … Y40-10 (koddan ÖNCE yazıldı, commit c8922117a)
- **1.1 Ç7b açılır** (BAŞ MİMAR + karar (4) 2B-S3 = A + S238 = A): büyük kısmı ZATEN VARDI (§36 Y24-4 / Y24-5 — S234 "fatura" planı vadesi en önce gelen açık taksitten küçültür, fazlası carinin avansı; iptal aynı taksitlere geri büyütür). Yeni: (a) parası geri verilen iade (`geri: nakit`) — 2B-S3'ün kendi cümlesi "kart değişmez": kart aynen, iade taksit kapatmaz, C13.4 (11) Ç7b susması KALKTI; (b) Y23-6 (ii) gösterim: iadesi olan taksitli faturada iki okumanın AYNI çıktığı yer (kendi açık 0 → gösterilen 0, kartta 0) DEĞERLE; kendi açık > 0 ve 'Taksitte' bayrağı SUS (BAŞ MİMAR KARARI GEREKİYOR — görünüm, para değil); (c) fazlası avans (2B-S3) — Y24-4'te zaten var, mutant 466 ile korunur.
- **1.2 Kilitten sonra yazılan iade, kilitli dönemdeki taksitli faturanın KENDİ kartı** (S-KS35-2 = A + S-UD4586-1 = A): Y35-13 (c) SUS'u KALKTI; iade `kldk2` bağı — kart küçülmez (900 kalır), faturanın kendi kartının taksitlerini vadesi en önce gelen AÇIK taksitten kapatır, taksit başına üst sınır L_b itibarıyla açık kısım (§44 Y32-4 / §46 Y34-6 — kilit anındaki kapanışlar yerinde), artanı kendi gününde bağsız ('i' havuzu: carinin en eski açık borcu, yoksa açık iade belgesi). Kapsayan Mevcut Borç kartında S-KLDK-2 = A DEĞİŞMEDİ.
- **1.3 Kilit kalkınca / faturanın gününden önceye geri alınınca** (KS35-1 = A + S-UD4586-3 = A): Y35-13 (b) SUS'u KALKTI; güncel kilit zinciri faturayı artık kapsamıyorsa kilit ADIMININ KENDİSİNDE kart, iadenin YAZILDIĞI anki kilitsiz planla küçülür (taksitli: Y24-4; Mevcut Borç kartı: §51 Y39-3 "bağlar önce"). Kilit fatura ile iade arasına alınırsa (c) fatura hâlâ kilitli → 1.2 sürer. Küçülmüş Mevcut Borç kartına kalanı aşan Taksit Tahsilatı RET, kilitliyken KABUL (BAŞ MİMAR 11:51; k40-09 … k40-17 cari M).
- **1.4 Yeniden kilit / kilit kalkıkken iade iptali** (S-UD4586-4 = A): yeniden kapsayınca küçülme TERSİYLE aynı taksitlere, kesildikleri tutarla (S238 düzeni); kilit kalkıkken iptal S238 = A, sonra yeniden kilit iadesiz carideki gibi.
- **1.5 Kilitli hâlde kartın kendi hesabı** (BAŞ MİMAR 12:36): KAPSAM DIŞI — dilde taksitli faturanın KENDİ kartına Taksit Tahsilatı yok (girdi §3: yeni adım açılmaz) → DENENMEYEN + SÜRÜCÜ İÇİN. Kapsayan Mevcut Borç kartında 1.5 yok (S-KLDK-2 = A).
- **1.6 S-DKUD4586E-1 = B (BİLİNEN SINIF)**: beklenen A ("yazıldığı anki taksit") — kâhin iki okuma dünyası kurar (SK-55 düzeni); sınıfta (aynı faturaya kilitten sonra iki iade, biri iptal) iki dünyada FARKLI çıkan alanlar SUS + belirsiz "S-DKUD4586E-1 = B — BİLİNEN SINIF"; başka tetikleyicide ayrışma değer A ile yazılır + " · 1.6 ADAYI — <tetikleyici>".
- **1.7 Değişmeyenler**: S-K4B3-2 = B / KS38-3 = A, S-K4B4-1 = A, S-KTA2-1 = B (DENENMEYEN aynen), S-KLDK-2 = A, KS38-1 / KS38-2 / S-KC37-1, S-D82-1 = A (d82 SIP açık 300 DOKUNULMADI) — AYNEN.
- **§2 girmeyenler**: muhasebe kâhini (okunmadı / yazılmadı — İ16-12 çevresine gerek çıkmadı), devir, taksit sıra numarası / ekran / ileti / Mutabakat iç denetimleri, Gider Ödemesi / Gelir Tablosu / Bilanço / Ödeme Hatırlatma — dokunulmadı.

## Ç7b açılışının ve 1.6 yolunun gerekçesi
- Ç7b: 1.1 kuralı kâhinde zaten §36 S234 "fatura" planıyla duruyordu; susma yalnız planı OLMAYAN kolda (geri ödenen iade) ve gösterimdeydi. Geri ödenen iadede kuralın kendi cümlesi ("kart değişmez") tek okuma verdiği için açıldı; gösterimde iki okuma (Y23-3 / Y23-4) yalnız kendi açık 0 iken aynı → yalnız orası değerle, kalanı SUS (para etkisi yok).
- 1.6 SUS yolu (etiket değil): karşılaştırma aracı nedeni değil değeri okur; A'yı değerle yazmak 2.5.2'nin kullanıcıca bilinen farkını her koşuda kırmızı gösterirdi (yanlış eşleme). SUS yalnız iki dünyada FARKLI çıkan anahtarlarda; aynı çıkan (bakiye, fatura açığı, kart Toplam / Kalan, öbür vade günleri) DEĞERLE (k40-22: PK3 15.02 gecikmiş SUS, PK2 değer; k40-23: PK2 15.03 gecikmiş SUS, PK3 değer 1.300). Sınıf dışı ayrışma "1.6 ADAYI" etiketiyle DEĞERLE (beklenen "yazıldığı an") — elle senaryolarda ve öz testte bu etiket hiç tetiklenmedi (aşağıda rastgele bölüm).

## SÜRÜCÜ İÇİN
KARARLAR §52 "SÜRÜCÜ İÇİN (bakım 40)" (commit 4dc29ed33 + düzeltme): yeni adım / dil eki YOK; `iade` kilitten sonra kilitli taksitli faturaya KABUL ve değerle; `donem_kilitle` kaldır / geri al / yeniden koy sonrası kart değişimi AYNI denetimde; iadenin iptali (`fatura_iptal`) kilit kalkıkken S238 = A; yeni görünür anahtarlar `kart:fatura:<F>:toplam / kapali / kalan` (iadesi olan taksitli fatura) ve iadesi olan taksitli faturada kendi açık 0 iken `gosterilen` / `liste:gosterilen` / `kartta` 0; `taksitte` yazılmaz; "1.6 ADAYI" etiketli alan değer A; "S-DKUD4586E-1 = B — BİLİNEN SINIF" belirsiz kaydı olan caride ayrışan anahtarlar yazılmaz; kapsayan Mevcut Borç kartında kilit kalkınca kalanı aşan Taksit Tahsilatı RET. Değişmeyen alanlar: dil, öbür bütün adımlar ve anahtarlar.

## SUS'tan ÇIKAN / SUS'a DÖNEN anahtarlar (tam liste)
SUS'tan ÇIKAN (değerle):
- d71 k2 (Y40-3): `k2:cari:IK:gecikmis` 0, `k2:kart:KIK:odenen` 30000, `k2:kart:KIK:kalan` 30000 (önce `elleYok`); `k2:kart:KIK:toplam` 90000 → 60000; belirsiz ['k2','cari IK','S-KLDK-2'] kalktı. Taksit satırları `k2:kart:KIK:taksit1..3:odenen` `elleYok` KALDI (Y24-9 (iv) — küçülmeyle 0'a inen taksitin satırı; ayrı belirsiz).
- d80 k1 (Y40-3, KS35-1 = A): `cari:S:gecikmis` 30000, `fatura:SKF2:acik` 30000 (önce `elleYok`), `kart:KS:toplam` 60000, `:odenen` 30000, `:kalan` 30000; belirsiz ['cari S','S-KLDK-2'] kalktı.
- d82 k1 (Y40-2 + Y40-1 (b)): `cari:R:gecikmis` 0, `fatura:TFP:gosterilen` 0 (önce `elleYok`), `fatura:SIR:acik` 30000, `fatura:TFR:acik` 0, `TFR:gosterilen` 0, `TFR:kartta` 0, `TFP:kartta` 0; belirsiz ['cari R','tanımsız'] kalktı, ['fatura TFR','Y23-6 (ii)'] eklendi ('Taksitte' bayrağı — BAŞ MİMAR KARARI GEREKİYOR). `SIP:acik` 30000 AYNEN (S-D82-1 = A).
SUS'a DÖNEN (yalnız yeni senaryolarda): k40-22 `k1:cari:PK3:gecikmis` (15.02), k40-23 `k1:cari:PK2:gecikmis` (15.03) — S-DKUD4586E-1 = B — BİLİNEN SINIF.
'Taksitte' (Y23-6 (ii)) SUS'u iadesi olan taksitli faturalarda sürer (belirsiz satırı BAŞ MİMAR KARARI GEREKİYOR diye yazılır).

## Yeni / değişen elle senaryolar (beklenenler ELLE — KARARLAR §52 "Elle sayılar", kâhin koşulmadan; kurgu: F 01.12.2026 900 = 3 × 300, vadeler 01.02 / 01.03 / 01.04.2027; iade 10.01.2027; kilit 31.12.2026; Y40-10 kart tahsilatı yerine 10.12 bağsız 300 + eski borç D)
Ön ek: K = iade açığın içinde (K1 tahsilatsız-eski borçsuz, K2 bağsız 300 + D 1.000 11.12, K3 D 1.000 01.11, K4 D yok, ödemesiz), B = iade açığı aşan (B2 2 adet, B3 3 adet); A… kilitsiz, L… kilitli, U… kilit (a) kaldır / (b) 30.11'e geri / (c) 15.12'ye (fatura ile iade arası), R… kaldır → yeniden koy, Q… kaldır → iade iptali → yeniden koy, P… iki iade + ilkinin iptali (1.6), M kapsayan Mevcut Borç kartı (20.01 Taksit Tahsilatı 700: (a) / (b) RET, (c) KABUL). Tablo yalnız k1 gecikmiş / bakiye özetidir; tam değerler senaryonun `elleBeklenen`'inde (13–49 anahtar). "Kırmızıya döndüren" sütunu UTC yeni mutant koşusundan (`kc40-yeni-mutant-*`).

| Senaryo | Bakış | Cariler | Gecikmiş (elle, TL) | Bakiye (elle, TL) | Kırmızıya döndüren yeni mutantlar (UTC) | Hangi yanlış kod geçerdi (ders 59) |
|---|---|---|---|---|---|---|
| k40-01-c5c-2b-s3-ornek-ve-geri-odenen-iade | 2027-03-15 | E, G | E 3.000; G 600 | E 6.000; G 900 | 467 | E: son taksitten küçülen (B, mutant 335) 15.03 gecikmiş 6.000 (elle 3.000). G — parası geri verilen iade (`geri: nakit`): kart değişmez (900), t1 + t2 gecikmiş 600 (ders 59: geri ödenen iadeyi kartı küçülten okuma — mutant 467 — kartı 600 yapar / susar). Elle, kâhin koşulmadan |
| k40-02-c5c-c7b-kilitsiz-iade-15-01 | 2027-01-15 | AB2, AB3, AK2, AK3 | AK2 1.000; AK3 1.000; AB2 700; AB3 0 | AK2 1.300; AK3 1.600; AB2 700; AB3 -100 | 466 | Son taksitten küçülen (335) AK3 15.02 1.300; iptalde son taksite (337) AI3 15.02 1.000 / AI2 15.03 1.000; fazlasını kartta borç bırakan (466) AB2 1.000 |
| k40-03-c5c-c7b-kilitsiz-iade-15-02 | 2027-02-15 | AB2, AB3, AI2, AI3, AK2, AK3 | AK2 1.000; AK3 1.000; AB2 700; AB3 0; AI2 1.000; AI3 1.300 | AK2 1.300; AK3 1.600; AB2 700; AB3 -100; AI2 1.600; AI3 1.900 | 466 | Son taksitten küçülen (335) AK3 15.02 1.300; iptalde son taksite (337) AI3 15.02 1.000 / AI2 15.03 1.000; fazlasını kartta borç bırakan (466) AB2 1.000 |
| k40-04-c5c-c7b-kilitsiz-iade-15-03 | 2027-03-15 | AB2, AB3, AI2, AI3, AK2, AK3 | AK2 1.000; AK3 1.300; AB2 700; AB3 0; AI2 1.300; AI3 1.600 | AK2 1.300; AK3 1.600; AB2 700; AB3 -100; AI2 1.600; AI3 1.900 | 466 | Son taksitten küçülen (335) AK3 15.02 1.300; iptalde son taksite (337) AI3 15.02 1.000 / AI2 15.03 1.000; fazlasını kartta borç bırakan (466) AB2 1.000 |
| k40-05-c5c-kilitten-sonra-iade-15-01 | 2027-01-15 | LB2, LB3, LI3, LK1, LK2, LK3, LK4 | LK1 0; LK2 1.000; LK3 1.000; LK4 0; LB2 700; LB3 0; LI3 1.000 | LK1 300; LK2 1.300; LK3 1.600; LK4 600; LB2 700; LB3 -100; LI3 1.900 | 459, 461 | artı küçülten (443) LK2 kart 600; bağsız dağıtan (459) LK3 15.01 700; en yeniden kapatan (460) LK3 15.02 1.300; artanı düşen (461) LB2 1.000 |
| k40-06-c5c-kilitten-sonra-iade-15-02 | 2027-02-15 | LB2, LB3, LI3, LK1, LK2, LK3, LK4 | LK1 0; LK2 1.000; LK3 1.000; LK4 0; LB2 700; LB3 0; LI3 1.300 | LK1 300; LK2 1.300; LK3 1.600; LK4 600; LB2 700; LB3 -100; LI3 1.900 | 459, 460, 461 | artı küçülten (443) LK2 kart 600; bağsız dağıtan (459) LK3 15.01 700; en yeniden kapatan (460) LK3 15.02 1.300; artanı düşen (461) LB2 1.000 |
| k40-07-c5c-kilitten-sonra-iade-15-03 | 2027-03-15 | LB2, LB3, LI3, LK1, LK2, LK3, LK4 | LK1 0; LK2 1.000; LK3 1.300; LK4 300; LB2 700; LB3 0; LI3 1.600 | LK1 300; LK2 1.300; LK3 1.600; LK4 600; LB2 700; LB3 -100; LI3 1.900 | 459, 460, 461 | artı küçülten (443) LK2 kart 600; bağsız dağıtan (459) LK3 15.01 700; en yeniden kapatan (460) LK3 15.02 1.300; artanı düşen (461) LB2 1.000 |
| k40-08-c5c-kilitten-sonra-iade-15-04 | 2027-04-15 | LB2, LB3, LI3, LK1, LK2, LK3, LK4 | LK1 300; LK2 1.300; LK3 1.600; LK4 600; LB2 700; LB3 0; LI3 1.900 | LK1 300; LK2 1.300; LK3 1.600; LK4 600; LB2 700; LB3 -100; LI3 1.900 | 459, 461 | artı küçülten (443) LK2 kart 600; bağsız dağıtan (459) LK3 15.01 700; en yeniden kapatan (460) LK3 15.02 1.300; artanı düşen (461) LB2 1.000 |
| k40-09-c5c-kilit-a-kaldirilir-15-01 | 2027-01-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.000; UK3 1.000; UK4 0; M 0 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | 462, 463, 466 | ilit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-10-c5c-kilit-a-kaldirilir-15-03 | 2027-03-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.000; UK3 1.300; UK4 300; M 300 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | 462, 463, 466 | ilit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-11-c5c-kilit-a-kaldirilir-15-04 | 2027-04-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | 462, 463, 466 | ilit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-12-c5c-kilit-b-faturadan-once-15-01 | 2027-01-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.000; UK3 1.000; UK4 0; M 0 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | 462, 463, 466 | lit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-13-c5c-kilit-b-faturadan-once-15-03 | 2027-03-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.000; UK3 1.300; UK4 300; M 300 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | 462, 463 | lit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-14-c5c-kilit-b-faturadan-once-15-04 | 2027-04-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | 462, 463 | lit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-15-c5c-kilit-c-fatura-ile-iade-arasi-15-01 | 2027-01-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.000; UK3 1.000; UK4 0 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M 600 | 459, 461 | ilit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | 2027-03-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.000; UK3 1.300; UK4 300 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M -100 | 459, 460, 461 | ilit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | 2027-04-15 | M, UB2, UK2, UK3, UK4 | UB2 700; UK2 1.300; UK3 1.600; UK4 600 | UB2 700; UK2 1.300; UK3 1.600; UK4 600; M -100 | 459, 461 | ilit kalkınca kartı kilitteki hâlinde bırakan iki okuma — 462 (iade kapatmayı sürdürür: UB2 kart 900, M tahsilat kabul) ve 463 (hayalet: UB2 gecikmiş 100) |
| k40-18-c5c-kilit-kaldir-yeniden-koy-15-02 | 2027-02-15 | RB2, RK2, RK3 | RB2 700; RK2 1.000; RK3 1.000 | RB2 700; RK2 1.300; RK3 1.600 | 459, 460, 464 | geri büyümeyen (464) RK3 kart 600; geri gelen tutarı son taksite yazan (465) RK3 15.03 1.000 (RK2'de iki okuma aynı) |
| k40-19-c5c-kilit-kaldir-yeniden-koy-15-03 | 2027-03-15 | RB2, RK2, RK3 | RB2 700; RK2 1.000; RK3 1.300 | RB2 700; RK2 1.300; RK3 1.600 | 460, 464, 465 | geri büyümeyen (464) RK3 kart 600; geri gelen tutarı son taksite yazan (465) RK3 15.03 1.000 (RK2'de iki okuma aynı) |
| k40-20-c5c-kilit-kaldir-iade-iptal-yeniden-koy-15-02 | 2027-02-15 | QK2, QK3 | QK2 1.000; QK3 1.300 | QK2 1.600; QK3 1.900 | — | iptalde son taksite (337) QK3 15.02 1.000, QK2 15.03 1.000 |
| k40-21-c5c-kilit-kaldir-iade-iptal-yeniden-koy-15-03 | 2027-03-15 | QK2, QK3 | QK2 1.300; QK3 1.600 | QK2 1.600; QK3 1.900 | — | iptalde son taksite (337) QK3 15.02 1.000, QK2 15.03 1.000 |
| k40-22-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-02 | 2027-02-15 | PK2, PK3 | PK2 1.000 | PK3 1.600; PK2 1.300 | 468 | US'u kaldıran (468) → `elleYok` kırmızı |
| k40-23-c5c-s-dkud4586e-1-iki-iade-ilki-iptal-15-03 | 2027-03-15 | PK2, PK3 | PK3 1.300 | PK3 1.600; PK2 1.300 | 460, 468 | US'u kaldıran (468) → `elleYok` kırmızı |
| d71-c5c-mahsup-kilit-komsular | 2027-01-15 | EK, IK, M, M0, SK, SS | M 0; M0 600; SK 0; IK 0; EK 0 | M 10.000; M0 600; SK 600; IK 300; EK 0; SS 500 | 462, 463, 464, 465 | G3 — değişen beklenti (aşağıda) |
| d80-c5c-s-kldk-2-kilit-kalkinca-sus | 2027-01-15 | S | S 300 | S 600 | 463 | G3 — değişen beklenti (aşağıda) |
| d82-c5c-fazla-odeme-taksitli-fatura-iadesi | 2027-01-15 | P, R | P 0; R 0 | P -350; R -350 | 461, 466 | G3 — değişen beklenti (aşağıda) |
| k40-24-c5c-1-6-adayi-iadeden-sonra-bagsiz-tahsilat-kilit-kalkar (kurgu ayrı: F 900 = 3 × 300, 19.12 bağsız 300, kilit 31.12, 04.01 iade 2 adet + aynı gün iadeden SONRA bağsız 300; k1 kilitli / k2 kilit kalkar / k3 yeniden kilit) | 2027-02-15 | Z | Z 0 (k1 / k2 / k3) | Z −300 (k1 / k2 / k3); FZ açık 0, kart Kalan 0; kart Toplam k1 900, k2 300, k3 900 | 469 | 'kilidin kalktığı an' okuması (04.01 tahsilatı taksit 2'yi kapatmış sayılır, yalnız taksit 3 kesilir) k2 Toplam'ı 600 yapar → 469 kırmızı; bakiye ve gecikmiş iki okumada aynı, değeri yalnız Toplam ayırır; `elleBelirsiz` ['1.6 ADAYI','FZ:toplam'] |

Not (ders 38 — kırmızının nedeni): 461 ve 466 elle tabloyu iki biçimde kırmızıya çevirir — d82'de değerle (SIR / SIP açık 300 → 0: artanın gittiği iade belgesi açığı kaybolur), k40'ta carinin gecikmişi tanımsız olur (artan düşünce açık kalemler bakiyeyi tutmaz → C16.4 susması). 467 k40-01 G'de kart Toplam 900 → 600 (beklenen neden) + C13.4 (11) susması. 468 SUS kümesinde: `elleYok` anahtarı yazılır (k40-22 PK3, k40-23 PK2 gecikmiş 1.300).

## ANA YANIT (15:23 UTC) — öz test, yeni mutantlar, eski kâhin kırmızısı (ham çıktılar `docs/kanit/2026-12-11/kc40-*`, commit 00b185baa)
| Koşu | TZ=UTC | TZ=Europe/Istanbul |
|---|---|---|
| Öz test (`oz-test.py` — elle tablolar + BÜTÜN mutantlar ≥ 200 + değişmez bölümleri) | `kc40-oz-test-utc-2` GEÇTİ 19135/19135, çıkış 0, ~6,5 dk | `kc40-oz-test-ist` GEÇTİ 19135/19135, çıkış 0, ~6,5 dk |
| Yeni mutantlar 459–468 (`kc40-arac/yeni-mutant.py`; senaryo + alan + değer yazar) | `kc40-yeni-mutant-utc` 10/10 yakalandı, YAŞAYAN 0, çıkış 0 | `kc40-yeni-mutant-ist` 10/10, YAŞAYAN 0, çıkış 0 (çıktı UTC ile bayt bayt aynı) |
| Eski kâhin (taban `t252-ud4586e-son` kopyası, değişiklikten ÖNCE alındı) yeni / değişen 26 senaryoda (`kc40-arac/kirmizi.py`) | `kc40-eski-kirmizi-utc` 26/26 KIRMIZI, çıkış 0 | `kc40-eski-kirmizi-ist` 26/26 KIRMIZI (UTC ile aynı) |

- İlk UTC koşusu (`kc40-oz-test-utc`): 19112/19135 — 23 başarısız, HEPSİ öz testin G1 denetimi (§19 Y7-1: seriden numara alan belgeler senaryoda tarih sırasıyla); k40 üreticim adımları cari cari diziyordu. Adımlar engel (kilit / kontrol) bölümleri içinde tarihe göre kararlı sıralandı (`kc40-arac/sirala.py`), elle değerler değişmedi (aynı cari içinde sıra korunur; para tarih sırasıyla işlenir), ikinci koşu temiz.
- Yaşayan mutant: YOK (öz test BÜTÜN mutantları ≥ 200 değerle / SUS kümesiyle yakaladı; "YAKALANMADI" satırı 0). 444 kaldırıldı (Y35-13 (b) SUS'u kural oldu). Önceki bakımların mutantları aynen yakalanıyor; 335 / 337 / 443 ayrıca k40'ta da kırmızı (335: E 15.03 6.000, AK3 / AK2 / UK2 1.300; 337: AI3 / AI2 / RK3 / QK3 / QK2 1.000; 443: kilitli kartlar Toplam 600 / 300).
- Yeni mutantların kırmızısının nedeni (ders 38; ilk kırmızı alan): 459 LK2 15.01 gecikmiş 1.000 → 700 (iade bağsız: eski borcu kapatır); 460 LK3 15.02 1.000 → 1.300 (en yeni taksit kapanır); 461 d82 SIR açık 300 → 0 ve k40 LB2 gecikmiş tanımsız (artan düşünce kalemler bakiyeyi tutmaz); 462 UB2 kart Toplam 300 → 900 (kilit kalkınca küçülmez), d71 k2 KIK 600 → 900; 463 UB2 15.01 gecikmiş 700 → 100 (hayalet — sorunun ölçümü); 464 RB2 kart 900 → 300 (yeniden kilitte büyümez); 465 RK3 15.03 1.300 → 1.000, d71 k3 taksit satırları; 466 d82 SIP açık 300 → 0, AB2 gecikmiş tanımsız; 467 G kart 900 → 600 (+ C13.4 (11) susması); 468 k40-22 / k40-23 `elleYok` anahtarı yazıldı (1.300).
- Eski kâhinde kırmızının nedeni (iki TZ aynı): kilitli / kilit değişen senaryolarda (k40-05 … k40-19, k40-22 / 23, d82 R) cari SUS — "C13.4 (11) … kilitten sonra kilitli dönemdeki faturaya bağlı iade … S-KLDK-2 (§47 Y35-13 (c))"; d71 k2 / d80 — "… kilit sonradan kaldırıldı / geri alındı — S-KLDK-2 (§47 Y35-13 (b))"; k40-01 G — geri ödenen iade C13.4 (11) Ç7b susması. KİLİTSİZ senaryolarda (k40-02 … k40-04, k40-20 / 21, k40-01 E) eski kâhinin gecikmiş / bakiye / fatura açığı değerleri YENİ İLE AYNI — kırmızı yalnız yeni görünen `kart:fatura:<F>:toplam / kalan` anahtarlarından (1.1'in kuralı tabanda zaten vardı — §36 Y24-4 / Y24-5; yorum tablosu Y40-1 "büyük kısmı zaten var"). Bu senaryolarda testin dişi 335 / 337 / 466 mutantlarıdır.

## G3 — taban `t252-ud4586e-son` (f7beac70c) kâhini ↔ bakım 40 kâhini (`kc40-arac/g3.py`; tabanın BÜTÜN elle senaryoları (119) + üretici s1 / ux18 / m2 / c5c / m28 tohum 1–10 × 120 = 169 senaryo × kural 2.5.0 ve 2.4.9 = 338 koşu)
| | TZ=UTC (`kc40-g3-utc`) | TZ=Europe/Istanbul (`kc40-g3-ist`) |
|---|---|---|
| Sonuç | 338 koşu, 7 farklı, **BEKLENMEYEN 0**, çıkış 0, ~36 sn | aynı (çıktı UTC ile bayt bayt aynı) |
- Kural 2.4.9: 0 fark (eski kurallar bayt bayt aynı). Rastgele üretici senaryolarında 0 fark (bu sınıfı — kilitten sonra taksitli faturaya iade — üreticiler kurmuyor; aşağıda rastgele bölüm).
- Farklı 7 koşunun hepsi 2.5.0, sınıflar: (1) elle tablosu bu bakımda değişen d71 / d80 / d82 — 60 anahtar + belirsiz (yukarıdaki SUS listesi); (2) iadesi olan taksitli faturanın kendi kartı anahtarları GÖRÜNÜR oldu (tabanda yazılmıyordu; değer yeni kural değil) — d54 `kart:fatura:FA5:{toplam 600, kalan 300, kapali false}` (k1, k2), d58 `kart:fatura:FR4:{toplam 600, kalan 600, kapali false}` (k0), d59 `kart:fatura:FU7:{toplam 600, kalan 600, kapali false}` (k0) — 15 anahtar; (3) Y40-1 (b) — d8 `fatura:F1:{gosterilen, liste:gosterilen, kartta}` = 0 (tam iade, kendi açık 0; tabanda Y23-6 (ii) SUS'u) — 3 anahtar; (4) belirsiz metni — d8 / d82 'Taksitte' satırı "gösterilen açığı / 'Taksitte'" → "'Taksitte' (… §52 Y40-1 (b)) … BAŞ MİMAR KARARI GEREKİYOR".
- Ç7b'nin değer verdiği ESKİ senaryolar: d8 (Y40-1 (b) gösterim) ve d82 (R cari, TFP / TFR gösterim). Eski elle senaryolarda geri ödenen iadeli taksitli fatura yok (Y40-1 (a) yalnız k40-01 G'de).
- Sınıflayıcı nasıl karar verir (ders 6 — sınıf adına güvenilmez): anahtar ancak (i) senaryo d71 / d80 / d82 ise, (ii) `kart:fatura:<F>` ve F iadesi olan taksitli fatura ve anahtar tabanda YOKSA, (iii) `fatura:<F>:gosterilen / kartta` = 0 ve tabanda YOKSA, (iv) sahibi cari kilit adımında bakım 40 kuralına girmişse (iz kc40) ya da (v) tabanda o cari Y35-13 / S-KLDK-2 / C13.4 (11) / Ç7b SUS'undaysa sınıflı; gerisi BEKLENMEYEN. Bu koşuda (iv) ve (v) hiç kullanılmadı (eski elle senaryolarda değişen cariler hep d71 / d80 / d82'de).

## Son hâl — öz test, yeni mutantlar, eski kâhin (rastgele §15 + k40-24 + mutant 469 eklendikten sonra; commit 5f2a549f9; kanıt f477935fd)
| Koşu | TZ=UTC | TZ=Europe/Istanbul |
|---|---|---|
| Öz test = TAM MUTASYON (elle tablolar + ≥ 200 BÜTÜN mutantlar + değişmez bölümleri + §15) | `kc40-oz-test-utc-3` GEÇTİ 20923/20923, çıkış 0, 394,9 sn | ana oturumda (görev metni gereği); §15'ten önceki hâli `kc40-oz-test-ist` 19135/19135, çıkış 0, 386,5 sn |
| Yeni mutantlar 459–469 | `kc40-yeni-mutant-utc-2` 11/11, YAŞAYAN 0, çıkış 0, 15,2 sn | `kc40-yeni-mutant-ist-2` 11/11, YAŞAYAN 0, çıkış 0, 15,5 sn (çıktı UTC ile aynı) |
| Eski kâhin k40-24'te | `kc40-eski-kirmizi-utc-2` 1/1 KIRMIZI | `kc40-eski-kirmizi-ist-2` 1/1 KIRMIZI (aynı) |
| Rastgele k40 (§15 tek başına, `kc40-arac/bolum15.py`) | `kc40-rastgele-k40-utc` 1764/1764, çıkış 0, 4 sn | `kc40-rastgele-k40-ist` 1764/1764, çıkış 0, 3,9 sn (çıktı UTC ile aynı) |

Tam mutasyon parça tablosu (TEST BÖLME): tek parça, çünkü ölçülen süre 6,6 dk ve 30 dk sınırının altında.
| Parça | TZ | Koşu adı | Sonuç | Çıkış | Süre |
|---|---|---|---|---|---|
| 1 / 1 (bütün mutantlar) | UTC | kc40-oz-test-utc-3 | 20923/20923, "YAKALANMADI" 0 | 0 | 394,9 sn |

- 469: k40-24 k2 kart Toplam 300 → 600; kırmızının nedeni beklenen (ders 38).
- Eski kâhinin k40-24 kırmızısı: Y35-13 (c) gereği cari SUS — "C13.4 (11) … kilitten sonra kilitli dönemdeki faturaya bağlı iade".
- Yaşayan mutant: YOK.

## Rastgele bölüm (üretici `--tur k40`, öz test §15)
- Kurgu: tohum 1–20 × 60 işlem; tohum başına yaklaşık 0,2 sn (20 tohum 4 sn).
  - Bugün 25.01 / 15.02 / 15.03 / 15.04.2027 arasından seçilir.
  - Her cari için:
    - Aralık'ta taksitli fatura (2–4 taksit); %15 olasılıkla düz fatura + Mevcut Borç kartı.
    - %50 eski borç ya da kilitten önce bağsız tahsilat.
    - İade: %70 kilitten sonra, %20 kilitten önce yazılmış, %10 yok; bunun %25'i kilit kalkınca iptal.
    - %30 olasılıkla kilitten sonra bağsız tahsilat.
  - Adım sırası:
    - Kilit 31.12, sonra k1.
    - Kilit kaldırılır ya da 30.11 / 15.12'ye geri alınır, sonra k2.
    - İptaller yapılır, sonra k2b.
    - Kilit yeniden konur, sonra k3.
- Değişmezler (1764 denetim):
  - (a) Çökmez.
  - (b) k1 / k2 / k2b / k3'te bakiye, kilit adımları çıkarılmış kopyayla aynı.
  - (c) k1'de kilitten sonraki iadeli taksitli faturanın kart Toplam'ı = fatura tutarı.
  - (d) k2'de kilit faturayı kapsamıyorsa carinin bütün anahtarları kilitsiz kopyayla aynı.
  - (e) k3, iptalsiz carilerde k1 ile aynı; iptalli carilerde iade + iptal çıkarılmış kopyayla aynı (ortak anahtarlar).
  - (f) "S-DKUD4586E-1" BİLİNEN SINIF satırı çıkmaz.
- 1.6 ADAYI: 9 tohumda (1, 2, 4, 6, 7, 9, 13, 19, 20).
  - Hepsinde tetikleyici aynı: kilitten sonra, iadeden SONRA (aynı gün ya da sonra), kilit kalkmadan önce yazılmış bağsız tahsilat.
  - Farklı anahtarlar yalnız k2 / k2b'de: `kart:fatura:<F>:toplam`, Mevcut Borç'ta `kart:<K>:toplam` ve `fatura:<F>:taksitte`.
  - Bakiye, gecikmiş, Kalan ve fatura açığı iki okumada aynı.
  - Kâhin girdi 1.3'e göre "yazıldığı an" değerini yazıyor, satırı '1.6 ADAYI' etiketiyle listeliyor.
  - Elle karşılığı k40-24'te; ters okuma mutant 469.

## KULLANICIYA SORULMALI
YOK. Para / kapama sorusu çıkmadı: iki okumada bakiye, gecikmiş ve açık aynı, yalnız kart Toplam ayrışıyor; o da girdi 1.3'te "yazıldığı an" diye yazılı.

## BAŞ MİMAR KARARI GEREKİYOR
1. Y23-6 (ii) 'Taksitte' bayrağı: iadesi olan taksitli faturada kendi açığı > 0 iken liste 'Taksitte' mi göstermeli? Kâhin bu anahtarı belirsiz bırakıyor (d82 TFR ve k40 iadeli faturalar). Gösterim konusu, para değil.
2. 1.6 ADAYI tetikleyicisinin sınıflaması (Y40-6): kilit kalkınca küçülme planı hangi andan kurulmalı? Kâhin "yazıldığı an"ı yazıyor. Program "kalktığı an"ı kullanıyorsa fark yalnız kart Toplam / 'Taksitte' gösteriminde çıkar (k40-24 k2: 300 ↔ 600). Ana oturum sınıflar.

## SONRAKİ SÜRÜME (programı değiştirmeyen; 20.11 kuralı)
- d82 SIP beklentisi 2.5.3'te düzeltilecek (S-D82-1 = A); bu bakımda AYNEN kaldı.
- '1.6 ADAYI' / BİLİNEN SINIF etiketini düşüren bir mutant elle DEĞERLERLE yakalanamaz; yalnız `elleYok` / `elleBelirsiz` ile yakalanır (468 böyle yakalanıyor).
- Rastgele üreticide eksik yollar: kart tahsilatının RET yolu, kilidin ileri alınması, iki iade + ilkinin iptali (bu sonuncusu yalnız elle k40-22 / k40-23'te).
- Alt dünyadaki `_kc40_plan_simdi` "kalktığı an"a yaklaşık bir okuma; yalnız karşılaştırma etiketi için kullanılıyor.
- Y24-9 (iv): küçülmeyle 0'a inen taksit satırları `elleYok` olarak kaldı.
- Eski kâhin kopyası `git archive` ile alındı. Kâhin Python ve sürüm etiketi okumuyor, bu yüzden fark etmez; yine de bir sonraki bakımda `git worktree add --detach` ile alınmalı (BELLEK GRUBU kuralı).

## DENENMEYEN
- Madde 1.5'in kendisi ve ters mutantı: kilitli hâlde kartın kendi tahsilat sınırı ve önerilen taksit dilde yok. Kâhin kartın kendi kalanını yazıyor, sınır / RET yolunu denetlemiyor.
- 1.3'ün taksitli faturanın KENDİ kartına kart tahsilatı yolu: Y40-10 gereği bağsız tahsilatla uyarlandı.
- S-KTA2-1, yani 2.5.1'in yazdığı iade verisi: kâhin sürüm verisi taşımıyor.
- Devirli dosya: kâhin dilinde devir adımı yok.
- TZ farkı: tarihler gün düzeyinde, iki TZ çıktısı bayt bayt aynı. Ayın / yılın sınır saatleri ayrıca denenmedi.
- Son hâlin İstanbul tam mutasyonu (öz testin tamamı): görev gereği ana oturumda.
- Program ile kâhin karşılaştırması (`npm run test:kahin-cari`): ana oturumda.

## OKUNAN DOSYALAR (bağımsızlık denetimi için; hepsi görev metninin izin verdiği yerler)
- `docs/devir/2.5.2-DEVAM/kc40-istem.txt` (tamamı) ve `docs/devir/2.5.2-DEVAM/kc40-kararlar.md` (tamamı; 67–84 ve 98–140 yeniden).
- `docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md` (1–120). CLAUDE.md oturumla yüklendi.
- `test/bagimsiz/cari/KARARLAR.md`:
  - başlık listesi (grep) ve 'KS35-1', 'Y23-6', 'Y40-3', 'Y37-7', 'G3' aramaları (python, satır satır);
  - satırlar 366–382, 920–968, 4612–4650, 5115–5140, 5236–5262, 5274–5333, 5765–5778, 7295–7323, 7330–7337, 7364–7382, 7405–7430, 7489–7707, 7698–7760 (kendi §52 eklerim dahil).
- Kendi kâhin dosyalarım:
  - `test/bagimsiz/cari/model.py` (7148–7240 ve kendi değiştirdiğim bölümler);
  - `oz-test.py` (1–125, 427–540, 626–640, 721–760, 900–916; argv / environ grep);
  - `uretici.py` (1–45, 672–830);
  - `README.md` ('oz-test' geçen satırlar);
  - `senaryolar/` (d79, d80, d82, d71 ve kendi k40 dosyalarım);
  - `kos.mjs` (yalnız 'oz-test / uretici / TZ / python' grep'i; koşulmadı, değişmedi).
- `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-2B.md`: madde 32 / 35 / 2B-S3 yerini bulma aramaları, 110–150, 228–236.
- `test/bagimsiz/muhasebe/README.md`: yalnız İ16-12 geçen satırlar (2686, 2763, 2791, 2834); OKUNDU, YAZILMADI.
- `/root/destek-ortam/yuk-kilit.sh` (head -30).
- Kendi araçlarım: `/root/destek-ortam/kc40/arac/*`.
- OKUNMAYANLAR: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (kanit.mjs yalnız çalıştırıldı), programın testleri, öbür kâhinler, YAPIM-ASAMASI.json, BILINEN.json, iş listeleri, öbür `docs/devir/**`, başka ajanların kanıtı.

## DEĞİŞEN YOLLAR (taban f7beac70c'ye göre)
- `test/bagimsiz/cari/model.py`, `oz-test.py`, `uretici.py`, `KARARLAR.md` (§52).
- `test/bagimsiz/cari/senaryolar/k40-01 … k40-24` (yeni) ve `d71-…`, `d80-…`, `d82-…` (elle tablo).
- `docs/kanit/2026-12-11/kc40-*` (ham çıktılar) ve `docs/kanit/2026-12-11/kc40-arac/` (kirmizi.py, yeni-mutant.py, g3.py, bolum15.py, sirala.py, uret.py, denetle.py).
- `docs/devir/2.5.2-DEVAM/kc40-rapor.md`.
- Başka yol yok. YAPIM-ASAMASI.json, BILINEN.json ve kos.mjs değişmedi.

## COMMIT LİSTESİ (eskiden yeniye)
c8922117a KARARLAR §52 (koddan önce) · d5399f4a8 kurallar + 23 senaryo + d71/d80/d82 + mutantlar 459–468 · d3d6cabfd rapor taslağı · 4dc29ed33 KARARLAR kod sırasında netleşen + SÜRÜCÜ İÇİN · 274a6def7 adım adı düzeltmesi · 7e0b62bd8 k40 adım sırası (G1) · 1e83c05f2 / 07d5413e6 SÜREN KOŞU · 762419518 / 1486c1639 rapor bölümleri · 00b185baa Kanıt (ANA YANIT) · a073b64bf rapor ANA YANIT · aec576139 Kanıt G3 · 5f2a549f9 rastgele bölüm + k40-24 + 469 · f477935fd Kanıt (tam mutasyon UTC, rastgele / mutant / eski iki TZ) · (bu rapor commit'i)

## ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR (çalışma kökünden; `KANIT_DIR` ve `TMPDIR` kendi klasörüne; eski kopya: `git worktree add --detach <klasör> f7beac70c`)
- Öz test / tam mutasyon, UTC (394,9 sn): `TZ=UTC node tools/kanit.mjs kos kc40-oz-test-utc -- python3 -I -B test/bagimsiz/cari/oz-test.py`
- Öz test / tam mutasyon, İstanbul (yaklaşık 6,5–7 dk): `TZ=Europe/Istanbul node tools/kanit.mjs kos kc40-oz-test-ist -- python3 -I -B test/bagimsiz/cari/oz-test.py`
- Yeni mutantlar 459–469 (yaklaşık 15 sn / TZ): `TZ=<tz> node tools/kanit.mjs kos kc40-yeni-mutant -- python3 -I -B docs/kanit/2026-12-11/kc40-arac/yeni-mutant.py test/bagimsiz/cari`
- Eski kâhin kırmızısı, 27 senaryo (1 sn altı): `TZ=<tz> node tools/kanit.mjs kos kc40-eski-kirmizi -- python3 -I -B docs/kanit/2026-12-11/kc40-arac/kirmizi.py <eski>/test/bagimsiz/cari test/bagimsiz/cari/senaryolar/k40-*.json test/bagimsiz/cari/senaryolar/d71-*.json test/bagimsiz/cari/senaryolar/d80-*.json test/bagimsiz/cari/senaryolar/d82-*.json`
- G3, 338 koşu (36 sn): `TZ=<tz> node tools/kanit.mjs kos kc40-g3 -- python3 -I -B docs/kanit/2026-12-11/kc40-arac/g3.py <eski>/test/bagimsiz/cari test/bagimsiz/cari`
- Rastgele k40 §15 (4 sn): `TZ=<tz> node tools/kanit.mjs kos kc40-rastgele -- python3 -I -B docs/kanit/2026-12-11/kc40-arac/bolum15.py test/bagimsiz/cari`
- Program ↔ kâhin: `npm run test:kahin-cari` (ana oturum; süresi burada ölçülmedi).
