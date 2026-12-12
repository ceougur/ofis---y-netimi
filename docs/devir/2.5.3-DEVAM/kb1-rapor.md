# KB-1 — Cari kâhini bakımı 41 — rapor taslağı (2.5.3)

ANA YANIT HAZIR: d75d67423 (05:32 UTC; başlangıç 04:50 UTC — hedef 90 dk içinde)

SÜREN KOŞU: yok (bütün koşular bitti — 06:25 UTC)

## İlerleme
- 04:50 UTC başlangıç; taban t253-taban (2b3282a3a), kâhin klasörünün son commit'i 5f2a549f9 (bakım 40) — doğrulandı.
- İş 0 (kural başına yorum, KODDAN ÖNCE): KARARLAR §53 — commit 48a9d3923.
- 05:11 UTC — İş 1 (model) + İş 2 (elle senaryolar k41-01 … k41-07; k40-22 / k40-23 / k40-24 / d82 / d94 güncellendi) + öz test SUSMA kümesi: her yeni senaryo elle sayılarla yeşil; mutantlar 470–478, 481 k41 / d82 / d94 / k40-22'de beklenen nedenle kırmızı (iki TZ), 479 / 480 d82'de elleYok / elleBelirsiz ile; 475 yalnız d82'de; 476 henüz yakalanmadı (öz testte bakılacak).
- Taban öz test (t253-taban, TZ=UTC): 20923/20923, 407 sn (yalnız süre bilgisi).
- 05:23 UTC — ilk öz test (kb1-oz-utc / -ist, commit 7a999bd): 21040/21097, 57 başarısız (iki TZ aynı). Nedenler okundu (ders 38): (1) k40-02 … k40-08 elle tabloları Y41-4 / Y41-6'nın doğrudan sonucu — güncellendi;
  (2) öz test §15 Y40-3 değişmezi ↔ girdi 1.6 istisnası (kilit kalkmış hâlde Toplam DEĞERLE, kilitsiz kopyada SUS) — değişmez yalnız bu anahtarda daraltıldı; (3) k41-02 adım sırası (G1 numara sırası) — düzeltildi.
  476 için ayırt edici k41-08 eklendi. Commit a6ee38b.
- 05:31 UTC — ikinci öz test (kb1-oz2-utc / -ist, commit a6ee38b): **21126/21126 GEÇTİ, iki TZ** (≈ 7 dk / koşu).

## SONUÇ (ANA YANIT)
Bakım 41 kodlandı: S-DKUD4586E-1'in kuralı TEK beklenti (iade başına kestiği taksit kaydı; iptalde yalnız o iadenin taksitleri geri yazılır; kayıt kart tahsilatı silme, kilit kaldır + yeniden koy, kilit geri al + yeniden ileri alda DEĞİŞMEZ), "1.6 ADAYI" ve "S-DKUD4586E-1 = B — BİLİNEN SINIF" etiketleri kalktı, KS39-1 = A (kalem geri döner) değerle.
Dil eki: `kart_tahsilat {fatura}` (faturanın KENDİ kartına Taksit Tahsilatı, K8 sınırı) ve `kart_tahsilat_sil {tahsilat}`. 1.4 kilitsiz / kilit kalkmış hâl TEK okuma (S234 fazlası carinin avansı); kilit VARKEN yazılmış iadenin artanı İKİ OKUMA → SUS (KS41-1).
1.5 tek okuma, DEĞİŞMEZ — ama BAŞ MİMAR'ın bu maddedeki beklentisi kullanıcının S-KLDK-2 = A örneğiyle çelişiyor → KULLANICIYA SORULMALI KS41-2. 1.6 kendi kart Toplam'ı (kilitsiz fazla + ödenmiş kısım) SUS; kilit kalkmış hâlde 1.2'nin kuralıyla DEĞERLE.
Öz test iki TZ'de 21126/21126; yeni mutantlar 470–481'in HEPSİ iki TZ'de DEĞERLE ve beklenen anahtarla yakalandı (458 / 468 kalktı); eski kâhin yeni / değişen 19 elle tablonun 17'sinde beklenen nedenle kırmızı (2'si ayırt etmez — aşağıda).

## 1.1–1.8 madde madde (ayrıntı KARARLAR §53 Y41-1 … Y41-10; commit 48a9d39 — KODDAN ÖNCE)
- 1.1 (S-DKUD4586E-1 → A'nın kuralı): iki dünya + SUS + etiket KALKTI. İade yazıldığı anda kestiği taksitleri KAYDEDER (tek kaynak, geri düşme yok, artan bağsız). Dağıtım sırası: kayıtlı iadeler → kendi kart tahsilatları → kaydı henüz kurulmamış iade. İptal edilen iade kuyruktan çıkar; kestiği taksitler geri açılır, öbür iadenin kaydı yerinde kalır. Kilit kalkınca küçülme KAYITTAN (bakım 40'ta yazıldığı anki kilitsiz plandandı — k41-08 farkı).
- 1.2 (S-FARK251-1): üç tetikleyicide (tahsilat silme; kilit kaldır + koy; kilit geri al + ileri al) kayıt DEĞİŞMEZ; "1.6 ADAYI" kalktı. Dil eki §3 (a) / (b) eklendi (SÜRÜCÜ İÇİN). E6-D kilitten bağımsız (k41-05 ↔ k41-06 aynı sayılar, yalnız Toplam kilitli 900 / kilitsiz 600). "Fazlasını Avans Yaz" ile kendi karta aşan tahsilat → SUS / DENENMEYEN.
- 1.3 (devirli dosya + K8): kapsam dışı — devir adımı dilde yok (BAŞ MİMAR kararıyla).
- 1.4 (S-D82-1 = A): OKUMA TEK (kilitsiz ya da kilit kalkmış taksitli kendi kart): S234 fazlası carinin AVANSI, iade belgesinde açık görünmez (d82 SIP 300 → 0; k40-02 … k40-04 IAB3 100 → 0). Gerekçe: kararın örneği aynen bu hâl ve bakiye / gecikmiş iki gösterimde aynı; tek fark belgenin açık sütunu, karar onu avans diyor. Taksitsiz fatura iadesi DEĞİŞMEZ (C13.4 (10) / KS8 — kullanıcı kuralı). Kilit VARKEN yazılmış iadenin L_b açığını aşan artanı İKİ OKUMA (C13.4 (10) "iade belgesinde açık" ↔ S-D82-1 genellemesi "avans") → SUS, KS41-1.
- 1.5 (kapsayan Mevcut Borç kartı): OKUMA TEK, DEĞİŞMEZ — S-KLDK-2 = A'nın kullanıcı örneği zaten kapsayan Mevcut Borç kartıdır ("kart ödenen 0 / kalan 600"); BAŞ MİMAR'ın "kendi kuralıyla yeniden okuma" beklentisi bu örnekle çelişiyor → kâhin programa / beklentiye uydurulmadı (ders 40), KULLANICIYA SORULMALI KS41-2. Tersinin mutantı 443 (27 elle senaryoda yakalanıyor).
- 1.6 (kendi kart gösterimi): kendi kartın Toplam'ı SUS — kilitsiz yazılmış iadenin küçülmesi açık kalanı aştı VE kartta ödenmiş kısım var (d82 TFP, k40-02 … k40-04 FAB2 / FAB3); kilit kalkmış hâlde 1.2'nin kuralıyla (kayıttan) DEĞERLE (girdinin istisnası). 'Taksitte' Y23-6 (ii) SUS AYNEN. Soru taslağı aşağıda (toplu sorular bölümünde).
- 1.7 (KS39-1 = A): kalem GERİ DÖNER — d94 F2 açık 0, ayrı kalem var; yeni k41-07 (kilit 01.11) aynı.
- 1.8 / §2 satırları: değişmeyenler AYNEN (Y41-8 … Y41-10).

## SÜRÜCÜ İÇİN (programın ekranındaki karşılık)
- YENİ ADIM `kart_tahsilat {cari?, fatura: <taksitli satış faturası>, tutar, tarih, yol?}`: faturanın KENDİ taksit kartından "Taksit Tahsilatı" (kart seçimi = o faturanın kartı). Tutar kartın kendi kalanını (kart tutarı − bu karta doğrudan alınan tahsilatlar − kilitli hâlde kayıtlı iadenin kestiği) aşarsa program "Kalanı Aşan Tutar" sorar; yanıtsız → adım `ret`, hiçbir satır yazılmaz. `fazlasiniAvansYaz: true` → kâhin SUS (DENENMEYEN). Eski `kart_tahsilat {kayit}` AYNEN.
- YENİ ADIM `kart_tahsilat_sil {tahsilat: <adım id>}`: o Taksit Tahsilatının silinmesi (Kasa'dan düşer). Kilitli dönemdeki tahsilat ve Mevcut Borç (kart_ac) kartının tahsilatı için senaryo KURULMAZ (kâhin `SystemExit`).
- ANLAMI DEĞİŞEN: kilit varken yazılmış iade → kilit kalkınca kart iadenin KAYDETTİĞİ taksitler kadar küçülür (bakım 40'ta "yazıldığı anki açık taksitler"); kilitsiz iadenin küçülme fazlası "avans" (iade belgesi açık 0).
- YENİ alan yok (denetim anahtarları aynı adlarla).

## SUS'tan / etiketten ÇIKAN ve SUS'a DÖNEN anahtarlar (elle tablolar; G3 tam liste aşağıda)
- ÇIKAN (değerle): k40-22 `k1:cari:PK3:gecikmis` = 130000; k40-23 `k1:cari:PK2:gecikmis` = 130000; d94 `k1:fatura:F2:acik` = 0, `k1:hareket:i2:var` = true. Etiket kalkan: k40-22 / k40-23 "S-DKUD4586E-1 = B" (BİLİNEN SINIF), k40-24 "1.6 ADAYI", d94 "KS39-1 / Y39-2".
- DÖNEN (SUS): d82 `k1:fatura:SIR:acik`, `k1:fatura:SIR:gosterilen`, `k1:fatura:SIR:liste:gosterilen` (KS41-1), `k1:kart:fatura:TFP:toplam` (1.6); k40-02 / -03 / -04 `k1:kart:fatura:FAB2:toplam`, `k1:kart:fatura:FAB3:toplam` (1.6); k40-05 / -06 / -07 / -08 `k1:fatura:ILB3:acik`, `:gosterilen`, `:liste:gosterilen` (KS41-1).
- DEĞERİ DEĞİŞEN: d82 `k1:fatura:SIP:acik` 30000 → 0; k40-02 / -03 / -04 `k1:fatura:IAB3:acik` 10000 → 0 (Y41-4).

## Elle senaryolar ve DERS 59 TABLOSU (beklenenler ELLE, KARARLAR §53 'Elle sayılar'; tarih seçimi: ayırt eden taksit vadesinin ERTESİ — gece yarısı İstanbul ↔ UTC kayması bir gün öne alsa vade günü olur, gecikmiş değişir → kırmızı)
| Senaryo | Ne denenir | Hangi yanlış kod geçerdi? (yanıt) | Yakalayan |
|---|---|---|---|
| k41-01 (02.02) | iki iade, ilki kilitliyken iptal; kilit kaldır / yeniden koy | iade2'yi en eski açığa kaydıran → gecikmiş 1.000 ≠ 1.300; iptalde geri yazmayan → F açık 300; kilit kalkınca en eskiden küçülten → k2 gecikmiş 1.000 | 470, 471, 473 |
| k41-02 (02.02) | SA iadeden önceki kart tahsilatı silinir; SB sonraki silinir; SC sıra | silmede kaydı yeniden kuran → SA gecikmiş 0; tahsilatı kayıtlı iadeden önce dağıtan → SC 700 / F 600; kendi kartı yok sayan → SC D 700. SB yalnız tetikleyici (ayırt etmez) | 472, 474, 481 |
| k41-03 (02.02) | kilit kaldır → tahsilat sil → kilit yeniden | yeniden kilitte kaydı yeniden kuran → k3 gecikmiş 0; geri büyümeyen → Toplam 600 | 473, 474, 464 |
| k41-04 (02.03) | kilit geri al (30.11) + ileri al | geri almada küçültmeyen / ileri almada geri büyümeyen. Kayıt = en eski açık bu kurguda AYNI → 470 / 473'ü AYIRT ETMEZ (yalnız tetikleyici; eski kâhinde de yeşil) | 462 / 463 / 464 (öz test) |
| k41-05 / k41-06 (02.04) | E6-D kilitli ↔ kilitsiz; K8 sınırı (700 RET, 100 kabul) | kendi kart hedefini yok sayan → F 600 / D 600; sınırsız kabul → 700 `ok`; tahsilatı iadeden önce sayan → F 300 | 474, 478, 481 |
| k41-07 (06.11) | KS39-1 = A, kilit 01.11 | kalemi kalıcı kaldıran → F2 100, kalem yok (gecikmiş AYIRT ETMEZ — F2 vadesi 20.09) | 477 |
| k41-08 (02.02) | bağsız t1'i kapatır, sonra tam iade, kilit kalkar | küçülmeyi yazıldığı anki plandan kuran → Toplam 300 ≠ 0; kilitliyken küçülten → k1 Toplam ≠ 900 | 476, 443 |
| k40-22 / k40-23 (15.02 / 15.03) | eski SUS → değer | iade2'yi en eski açığa kaydıran → 1.000 ≠ 1.300 (PK3'te 15.02, PK2'de 15.03 ayırt eder) | 470 |
| d82, k40-02 … -08 | 1.4 / 1.6 / KS41-1 | fazlayı belgede açık gösteren → 300 / 100; SUS'u değerle yazan → elleYok / elleBelirsiz | 475, 479, 480 |
| d94 | KS39-1 = A | kalemi kalıcı kaldıran | 477 |

## Mutant tablosu (öz test içinde, iki TZ AYNI — `kb1-kanit/kb1-oz2-{utc,ist}.log`)
470 (5 elle; ilk k40-22 PK3 gecikmiş) · 471 (7; k40-05 FLI3 Toplam) · 472 (2; k41-02 SA gecikmiş) · 473 (2; k41-01 k3 gecikmiş) · 474 (4; k41-02 SA) · 475 (4; d82 SIP açık) · 476 (1; k41-08 k2 Toplam) · 477 (2; d94 F2 açık) · 478 (2; k41-05 t7 durum) · 479 SUS kuralı (4; d82 TFP Toplam) · 480 SUS kuralı (5; d82 SIR açık) · 481 (2; k41-02 SC gecikmiş) — HEPSİ DEĞERLE / beklenen anahtarla. Zorunlu mutant eşlemesi: "kalan iade iptalden sonra en eski açığı kapatır" = 470; "iptal edilen iadenin taksitleri geri yazılmaz" = 471; "tahsilat silinince kayıt kayar" = 472; "kilit kaldır + koyda yeniden hesap" = 473; "kart tahsilatı kendi kart hedefini yok sayar" = 474; "1.4'te iade belgesi açık" = 475; "1.5'te kapsayan kart küçülmez (okuma tek)" = tersinin mutantı 443 (27 elle; 1.5 DEĞİŞMEZ, bkz. KS41-2); "1.7'de kalem kalıcı kalkar" = 477. Eski mutantlar 443, 460–467, 469 da iki TZ'de yakalanıyor; 458 / 468 KALKTI (kural oldu). Tam mutasyon taraması (UTC, parçalı) EN SONDA — 'Tam mutasyon' bölümünde.

## Eski kâhin kırmızısı (t253-taban 2b3282a kopyası `git archive` ile — öz testin git / etiket bağımlılığı yok; iki TZ AYNI; `kb1-kanit/eski-kahin-kirmizi-iki-tz.txt`)
| Tablo | Eski kâhin | Neden (okundu) |
|---|---|---|
| k41-01 | KIRMIZI | A3 gecikmiş ANAHTAR YOK — eski S-DKUD4586E-1 = B SUS |
| k41-02, -03, -05, -06 | KIRMIZI (çöker) | `KeyError: 'kayit'` — dil eki `kart_tahsilat {fatura}` eskide yok |
| k41-04 | yeşil | beklenen: kayıt = en eski açık bu kurguda aynı (ayırt etmez — yalnız tetikleyici) |
| k41-07, d94 | KIRMIZI | F2 açık / kalem ANAHTAR YOK — eski KS39-1 SUS |
| k41-08 | KIRMIZI | Toplam 300 — eski kilit kalkınca yazıldığı anki plan (Y41-1 (d) farkı) |
| k40-02 … -04 | KIRMIZI | IAB3 100 (eski: belgede açık) + FAB2 / FAB3 Toplam değerle (eski: 1.6 SUS yok) |
| k40-05 … -08 | KIRMIZI | ILB3 açık 100 değerle (eski: KS41-1 yok) |
| k40-22, -23 | KIRMIZI | gecikmiş ANAHTAR YOK (eski SUS) |
| k40-24 | yeşil | beklenen: değişen yalnız etiket (eski "1.6 ADAYI" satırı yazar; elle tablo değer denetler) — etiketin kalkışı öz testin rastgele k40 denetiminde ('1.6 ADAYI satırı 0') |
| d82 | KIRMIZI | SIP 300; SIR / TFP değerle |

## KULLANICIYA SORULMALI (TEK liste; önceki bakımlarda sorulanlar YİNELENMEDİ; kâhin bu alanlarda SUSAR; "Yaygın programlarda nasıl": hiçbirinde belge / ekran OKUNMADI — dayanak yazılmaz)
**KS41-1 — Kilit VARKEN yazılmış taksitli fatura iadesinin, faturanın kilit tarihindeki açığını aşan kısmı nerede görünür?** (para gösterimi — ders 43)
En küçük örnek (k40-05 LB3): taksitli satış F 900 TL (01.12.2026; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), eski borç D 200 TL (11.12), 10.12 bağsız tahsilat 300 TL (F'nin 1. taksitini kapatır), Dönem Kilidi 31.12, 10.01.2027 F'nin TAMAMI iade (900 TL). İade önce F'nin kilit günündeki açığını (600) kapatır, artan 300 önce D'yi (200) kapatır, 100 kalır.
- A: kalan 100 iade belgesinde AÇIK görünür (biz borçluyuz; mevcut C13.4 (10) "faturanın açığını aşan iade" kuralı — taksitsiz faturada böyle).
- B (ÖNERİ): kalan 100 carinin AVANSI (iade belgesi açık 0) — kilitsiz hâlin kararıyla (S-D82-1 = A) aynı; kilit kalkınca da gösterim değişmez.
- C (uç durum): böyle kalsın — kâhin susar, BİLİNEN SINIR olarak yazılır.
Her okumada AYNI: cari bakiye −100, gecikmiş 0, F açık 0, D açık 0, kart Toplam 900 / Kalan 0. AYIRAN: iade belgesinin açık sütunu (A 100 / B 0) ve Açık Kalemlerde 100'ün durduğu belge.

**KS41-2 — Faturanın tamamını içine alan Mevcut Borç kartı, kilit varken yazılan iade ve karttan Taksit Tahsilatı sınırı** (para / kapama — ders 43; BAŞ MİMAR'ın 1.5 değerlendirmesi kullanıcının S-KLDK-2 = A örneğiyle çelişiyor, kâhin değiştirilmedi)
En küçük örnek (k40-16 M): satış F 900 TL (01.12.2026), F'nin tamamını içine alan Mevcut Borç kartı 900 TL (02.12; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), Dönem Kilidi 31.12, 10.01.2027 F'nin 1 adedi iade (300 TL), kilit sürerken 20.01 karttan Taksit Tahsilatı 700 TL.
- A (kâhin bugün; S-KLDK-2 = A'nın kendi cümlesi + "kartın kendi kalanı = kart tutarı − karttan alınan para" sınırı): kart küçülmez (Toplam 900, iade kartın 300'ünü kapatır, Kalan 600); 700 KABUL (sınır 900); bakiye −100, 15.03 gecikmiş 0, Kasa +700.
- B (ÖNERİ): kart küçülmez (Toplam 900, Kalan 600 — S-KLDK-2 = A'nın örneği "kart ödenen 0 / kalan 600" AYNEN) ama tahsilat sınırı görünen Kalan'dır (600; K8 "kilitli hâlde tahsilat sınırı 2.5.1'deki gibi" bu karta da) → 700 "Kalanı Aşan Tutar", yanıtsız RET; bakiye 600, 15.03 gecikmiş 300 (2. taksit), Kasa 0. Programla para sonuçları AYNI, yalnız kart Toplam'ı 900 (program 600).
- C (BAŞ MİMAR / program / 2.5.1): kart 2.5.1'deki gibi küçülür (Toplam 600, Kalan 600); 700 RET; bakiye 600, gecikmiş 300, Kasa 0. S-KLDK-2 = A'nın örneğiyle (kart küçülmez) çelişir.
- D (uç durum): böyle kalsın (BİLİNEN SINIR).

**KS41-3 (1.6'nın soru taslağı) — Kilit yokken yazılan iadenin küçültmesi taksit kartının açık kalanını aşarsa, ödenmiş taksit kartta kalır mı?** (yalnız gösterim — para sayıları iki okumada aynı)
En küçük örnek (k40-02 AB2): taksitli satış F 900 TL (01.12.2026; 3 × 300, vade 01.02 / 01.03 / 01.04.2027), 10.12 bağsız tahsilat 300 TL (1. taksit kapanır), eski borç D 1.000 TL (11.12), kilit yok, 10.01.2027 F'nin tamamı iade (900).
- A (ÖNERİ — kâhinin bugünkü okuması): ödenmiş 1. taksit kartta kalır — kart Toplam 300, Ödenen 300, Kalan 0; iadenin açık taksitleri aşan 300'ü carinin avansı → D'yi kapatır.
- B (program / 2.5.1): kart iade kadar kesilir — Toplam 0, Ödenen 0, Kalan 0; 1. taksite yatan 300 bağsız sayılır → D'yi kapatır.
- C (uç durum): böyle kalsın — kâhin bu sütunda susar (BİLİNEN SINIR).
Her okumada AYNI: cari bakiye 700 (1.000 + 900 − 300 − 900), 15.01 gecikmiş 700 (D), F açık 0, D açık 700, kart Kalan 0. 'Taksitte' sütunu iki okumada da kâhinde SUS (Y23-6 (ii), ayrı BAŞ MİMAR maddesi). AYIRAN: kartın Toplam / Ödenen sütunları.

**KS41-4 — Faturanın kendi taksit kartına kalanı aşan Taksit Tahsilatında "Fazlasını Avans Yaz"** (uç; kâhin SUS / DENENMEYEN): örnek k41-06'nın 20.01 adımı (kartın kendi kalanı 300, tahsilat 700). A (ÖNERİ): Mevcut Borç kartındaki S118 B kuralı AYNEN — 300 kartı kapatır, 400 carinin avansı; B: tamamı karta yazılır (kart eksiye düşer); C (uç durum): böyle kalsın (BİLİNEN SINIR). Bakiye her okumada 600 (1.300 − 700). A: kart Kalan 0, avans 400 en eski açık D'yi kapatır → D açık 600, 02.04 gecikmiş 600. B: kart Kalan −400, D açık 1.000; gecikmiş kartın eksi kalanının düşülüp düşülmemesine bağlı (kâhinde tanımsız). AYIRAN: kart Kalan'ı, avans satırı, D'nin açığı ve gecikmiş.

**KS41-5 — Kartı Kapat ya da Düzenle görmüş taksitli faturanın kendi kartına Taksit Tahsilatı** (uç; kâhin SUS / DENENMEYEN): kartın "kendi kalanı" kapanmış / düzenlenmiş karta göre mi okunur? A (ÖNERİ): Kartı Kapat görmüş karta Taksit Tahsilatı girilemez (kart kapalı); Düzenle görmüş kartta sınır düzenlenmiş tutara göre; B: her iki durumda ilk tutara göre; C (uç durum): böyle kalsın (BİLİNEN SINIR).

## BAŞ MİMAR KARARI GEREKİYOR
- Yok (mimari seçim gerektiren yeni madde çıkmadı). Not: 1.5'teki BAŞ MİMAR değerlendirmesi kullanıcı kararıyla çeliştiği için para kuralı olarak KS41-2'ye taşındı (ders 43 — baş mimar vermez).

## ANA YANITTAN SONRA — koşular (açıkça)
- 05:40 UTC öz test kb1-oz3-utc (commit 411c0b5 — rastgele k40'a bakım 41 yolları + §15 K41 değişmezleri): 21213/21213; 05:52 kb1-oz3-ist: 21213/21213 (çıktı satır satır aynı). Yük 05:37'de 8,4 → bir kez beklendi (150 sn), 7,7 → iki TZ SIRAYLA koşuldu (paralel değil).
- 05:52 UTC G3 ilk koşu (kb1-g3-utc): 945 karşılaştırma, 44 farklı; sınıflayıcı 8 BEKLENMEYEN buldu — yeni kâhin k41-02 / k41-03'te ESKİ kiplerde (2.4.4 … 2.4.9) `SystemExit` ile çöküyordu (`kart_tahsilat {fatura}` ≤ 2.4.9'da `ret`, ardından `kart_tahsilat_sil` bulamadığı tahsilatı senaryo hatası sayıyordu). DÜZELTİLDİ (commit 40b287c: `kart_tahsilat_sil` ≤ 2.4.9'da `ret` — yazma adımının aynası). İlk koşunun ham çıktısı `kb1-kanit/g3-ilk-kosu-*`. (İlk G3 koşusunun `kanit` kaydı "özet satırı tanınmadı" — araç özet basmıyordu; sınıflayıcı eklendi.)
- 06:02 UTC öz test kb1-oz4-utc (commit 40b287c — SON model): 21213/21213. G3 kb1-g3b-utc (40b287c): **945/945, BEKLENMEYEN 0**.

## G3 özeti (bakım 40 kâhini t253-taban ↔ bakım 41; 189 senaryo [184 elle + 5 rastgele tohum 1 — rastgele girdi ESKİ üreticiden] × 5 kip = 945; `kb1-kanit/g3-son.json`, sınıflama `kb1-arac/g3-sinif.py`)
- Aynı 901 · farklı 44, HEPSİ girdi maddesine bağlı:
  - §3 dil eki — k41-02 / -03 / -05 / -06 × 5 kip (20): eski kâhin `KeyError: 'kayit'` (adım yok), yeni kâhin çökmez.
  - 1.7 KS39-1 = A — d94 ve k41-07 × 5 kip (10): 2.5.0'da 13, eski kiplerde 7 anahtar SUS → değer (F2 açık 0, kalem i2 var / kalan 100, takvim / projeksiyon / vade takip satırı). ESKİ KİPLERDE DE değişmesinin nedeni: bakım 39'un Y39-2 (c) dalı kipten bağımsızdı (eski kâhin KS39-1 SUS satırını 2.4.x kiplerinde de yazıyordu); KS39-1 = A aynı dalı değere çevirir. ANA OTURUMA NOT: eski kiplerin "bayt bayt aynı" ilkesinden bu tek sapma bilinçlidir.
  - 1.4 / 1.6 / KS41-1 — d82 (7 anahtar), k40-02 … -04 (5'er), k40-05 … -08 (3'er); 1.1 — k40-22, k40-23 (1'er), k41-01 (3); 1.2 (b) — k40-24 (yalnız etiket); 1.1 (d) + 1.4 — k41-08 (4); rastgele k40 t1 (30 anahtar: kilitli hâlde iade belgesi açığı SUS — KS41-1; kilit kalkmış hâlde 0 — Y41-4 avansı; '1.6 ADAYI' kalktı).
- Rastgele c5c / m28 / s1 / m2 tohum 1 ve bütün öbür elle senaryolar: 5 kipte AYNI.

## Rastgele bölüm (İş 6; `uretici.py --tur k40`, öz test §15 tohum 1–20 × 60; iki TZ)
- Bakım 41 yolları AYRI rastgele diziyle (eski adımlar ve sıraları 20 tohumda AYNEN — denetlendi): kilit VARKEN aynı faturaya ikinci iade (+ ara sıra ilk iadenin kilitliyken iptali), faturanın kendi kartına Taksit Tahsilatı (toplam iade adedi ≤ n − 1 → K8'in içinde), kilit kalktıktan sonra silinmesi.
- 20 tohumda: kendi karta Taksit Tahsilatı **66**, silinen **30**, iki iadeli fatura **11**; değişmez denetimi 1743 (K40) + K41 (her kendi kart tahsilatı `ok`; Kasa silmede silinen kadar düşer; bakım 41 yollu caride k3 bakiye = k1 + silinen + kilit kalkıkken iptal edilen iade); Y40-3'te 'değer ↔ SUS (1.6)' kabulü 47; '1.6 ADAYI' satırı 0.
- Tohum başına işlem sayısı 60 (+ bakım 41'in ek adımları, tohum başına 2–9); öz testin tamamı ≈ 6–7 dk / TZ (rastgele bölümün ayrı süresi ölçülmedi — öz test tek koşu).

## İş 8 (iç bakım)
- (a) YAPILDI: KARARLAR §47 'Birlikte okunan' — `kos.mjs` "okunmadı" olarak düzeltildi (geçmiş metin korunarak not).
- (b) YAPILMADI → SONRAKİ SÜRÜME: öz teste bölüm seçeneği (varsayılanın AYNEN kaldığını göstermek için iki TZ'de bir tam öz test daha gerekir — süre).
- (c) YAPILDI: Y37-3 / -5 / -6 / -8 için yalnız dil tasarım notu (KARARLAR §53 sonu; adım eklenmedi; iade Düzenle için kayıt sorusu kullanıcı kararı ister).

## Tam mutasyon (EN SONDA, bir kez, YALNIZ TZ=UTC — İstanbul'u ana oturum koşar; model 40b287c; `kb1-arac/mutasyon-tara.py`; kanıt `kb1-kanit/mut-utc-*`)
| Parça | Kayıt | Dosya | Bu parçada yakalanan | Süre |
|---|---|---|---|---|
| p1 | kb1-mut-utc-p1 GEÇTİ (koştu) | 63 | 300 / 439 | ≈ 8 dk |
| p2 | kb1-mut-utc-p2 GEÇTİ (koştu) | 62 | 290 / 439 | ≈ 5 dk |
| p3 | kb1-mut-utc-p3 GEÇTİ (koştu) | 62 | 298 / 439 | ≈ 4 dk |
- Birleştirme (`mut-utc-birlestir.txt`, çıkış 1): 439 mutant, 428 yakalandı, **11 YAŞAYAN** — 27, 38, 39, 41, 42, 44, 48, 49, 50, 55, 99 (HEPSİ 200'ün altı; bakım 41'in mutantları 470–481'in hepsi yakalandı).
- NEDEN OKUNDU (ders 38): aracımın kip eşlemesi dardı (dil/3 → 2.5.0 + 2.4.9, dil/2 → 2.4.6 + 2.4.5, dil/1 → 2.4.4); bu 11'i yakalayan senaryolar 2.4.4 / 2.4.5 kipinde. Tamamlayıcı tarama `kb1-arac/yasayan-yeniden.py` (bütün elle senaryolar × 5 kip): yeni kâhinde **11/11 YAKALANDI** (kb1-yasayan-yeni-utc), eski kâhinde de 11/11 (kb1-yasayan-eski-utc) → bakım 41 öncesinden kalan bir eksik DEĞİL, araç kip seçimi. **Birleşik sonuç: 439/439, YAŞAYAN 0.**
- Parçaların `kanit` kaydındaki "1/1" yalnız "parça koştu, çıkış 0" demektir (araç parça başına özet satırı basar, yaşayan hükmü birleştirmede).

## Komşular (yalnız `git grep` ile ad listesi — içerik okunmadı; ana oturum koşar)
`package.json` (`test:kahin-cari` → `test/bagimsiz/cari/kos.mjs`), `test/mutabakat/motor.mjs`, `test/fixtures/kilit3-zincir.mjs`, `test/fixtures/m2-degersiz-senaryo.mjs`, `test/izt-izleyen-tur-250.test.mjs`, `test/supheli-degersiz-s264-250.test.mjs`,
`test/supheli-degersiz-siniri-m2-251.test.mjs`, `test/yapim-asamasi-kapisi.test.mjs`, `tools/kanit.mjs`, `.github/workflows/ci.yml`, `.github/workflows/uzun-dogrulama.yml`; **mobil-yazma kâhini** (`test/bagimsiz/mobil-yazma/kahin.py`, `kahin_test.py`, `senaryolar.py`) cari kâhinine başvuruyor — model değiştiği için onun testleri de koşulmalı.

## SONRAKİ SÜRÜME (programı / kullanıcıyı etkilemez)
- İş 8 (b) öz teste bölüm seçeneği (varsayılanın aynı kaldığını göstermek iki TZ'de bir tam öz test daha ister).
- Tam mutasyon aracının kip seçimi: her senaryo × 5 kip (bu bakımda tamamlayıcı taramayla kapatıldı).
- Rastgele bölümün K41 değişmezlerinin mutant dişi (öz testin rastgele bölümü mutant koşmuyor); bakım 41 yollu carilerde §15 (e) yalnız bakiye farkını denetliyor — kaydın değişmezliği için çıktıdan daha zengin SAF değişmez önerisi.
- Rapor / araç: `kanit.mjs` parça kayıtlarına gerçek parça özeti (yakalanan / toplam) yazan biçim.

## DOĞRULANMADI
- Kâhin ↔ program (`npm run test:kahin-cari`) — ana oturumun işi; program kodu görülmedi.
- KS41-2'nin B / C ve KS41-3'ün B sütunundaki sayılar sorunun okumalarından ELLE türetildi (kodlanmadı); programın ekranı görülmedi.
- "Yaygın programlarda nasıl": hiçbir soruda belge / ekran okunmadı.
- İkinci saat diliminde G3 ve tam mutasyon (ana oturum).

## DENENMEYEN
- Kendi karta Taksit Tahsilatında "Fazlasını Avans Yaz" (SUS — KS41-4), Kartı Kapat / Düzenle görmüş faturanın kendi kartına tahsilat (SUS — KS41-5), kilitli dönemdeki kendi kart tahsilatının ve Mevcut Borç kartı tahsilatının silinmesi (senaryo kurulmaz), POS yoluyla kendi karta tahsilat (model destekler, elle senaryosu yok), iade Düzenle / devir / Alacak Yaşlandırma / Kural Farkı (dilde yok — İş 8 (c) tasarım notu).
- Tam `npm test`, e2e, komşu koşusu, tohum / mutabakat, kâhin ↔ program, gerçek veri, hız ölçümü (görev metnine göre ajana verilmedi).
- YÜK KURALI SAPMALARI (açıkça): 05:52'de öz test İstanbul ile G3 paralel (yük 3,6'dan başladı), 06:19'da 3. parça yük 6,2 iken beklemeden, 06:24'te tamamlayıcı tarama yük 8,3 iken beklemeden başlatıldı. Koşular başka ajanların yüküyle birlikte sürdü; hiçbiri öldürülmedi, hepsi çıkış 0 / beklenen sonuçla bitti.
