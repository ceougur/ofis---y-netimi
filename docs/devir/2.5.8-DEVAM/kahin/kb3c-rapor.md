# kb3c — CARİ kâhini bakımı 56 (2.5.8) raporu

Taban 5a69c5bf6 · yedek dalı `claude/ajan-258-kb3c` · kural metni `test/bagimsiz/cari/KARARLAR.md` §68.

## 1. Sonuç
Bakım 56 bitti: girdinin 1–5, 7, 8 ve 9 (9a … 9s) bölümleri modelde, 33 yeni elle senaryoda ve rastgele `k56` sınıfında. Öz testin tamamı yeşil (UTC, 38a512874 kodu; sonrasında yalnız belge değişti). Girdiyle açıklanmayan fark yok. Bir soru kullanıcıya sorulmalı (bölüm 5). Programa karşı koşulmadı.

## 2. Sayılar
| Denetim | Sonuç |
|---|---|
| Bütün elle tablolar (var olan + k56), `TZ=UTC` ve `TZ=Europe/Istanbul` | iki saat diliminde de 16.149 geçen, 0 kalan |
| Öz testin tamamı, `TZ=UTC` | 44.330 denetim, 44.330 geçti, 0 kaldı, çıkış 0 |
| Öz testin mutasyonsuz bölümü + 555, 556, 558, `TZ=Europe/Istanbul` | 43985 denetim, 43985 geçti, 0 kaldı |
| Yalnız k56 (33 dosya), iki saat dilimi | 3.743 / 3.743 |
| Rastgele k56, tohum 1–20 (saf hesap ↔ model) | 19.970 eşit, 0 fark; modelin yazmadığı 877 (851'i kararların değiştirmediği carinin taksit satırı, 26'sı iki yönlü cari) |
| Var olan sekiz üretici sınıfı, tohum 1–3 | çıktı bakım 55'le bayt bayt aynı |

**Önceki mutantlar:** dokuzu kalktı (298, 310, 312, 494, 502, 503, 506, 546, 550): gösterdikleri sayı S-258-71 ile artık yazılmıyor ya da o sayı artık başka yoldan hesaplanıyor; değerlerin kendisi elle tabloda duruyor. 409, 413, 417, 418 yeni Değersiz reddinin arkasında kalmıştı; iki elle müşteriyle (k56-14 ZI, ZJ) yeniden yakalanıyorlar.
**Öz testin saf hesapları** yeni kararlara göre değişti: aynı günün parası (S-258-133), kaporalı satış (S-258-122), iki işaretli ödemede alınan para (Y56-31), Değersiz reddinin ikinci koşulu (S-258-27, S-258-99), iadeli kartta yazılmayan sütunlar (S-258-71).

### Yeni mutantlar (k56 elle tablolarında kırmızı hücre ve ilk neden)
| Mutant | Kırmızı | İlk kırmızı (beklenen → mutant; TL) |
|---|---|---|
| 555 indirim kalanı yeniden eşit böler | 55 | IC gecikmiş 0 → 70 |
| 556 indirim carinin en önce gelen borcundan | 159 | IA gecikmiş 1.760 → 800 |
| 557 silinen iadeden sonrakiler yerinde | 54 | DA gecikmiş 0 → 160 |
| 558 Mahsup Et son taksitten | 102 | MA gecikmiş 300 → 600 |
| 559 kilitli iade en eski borca | 202 | YA K1 1. taksit 100 → 0 |
| 560 kart en eski borçtan | 11 | KA 1. taksit 300 → yazılmıyor |
| 561 Değersiz en eski borçtan | 24 | WE F1 açığı 0 → 1.100 |
| 562 Değersiz yazılmış borçta iade kabul | 22 | ZA iade ret → kabul |
| 563 alış hep 320 | 3 | mizan 120: 6.000 → yazılmıyor |
| 564 yalnız kendi ödemesi yeniden ölçülür | 6 | GD bakiye −10.000 → −6.000 |
| 565 sonraki ödeme de kapora | 48 | HA gecikmiş 0 → 4.800 |
| 567 SK-17'nin eski sırası | 3 | OC gecikmiş 0 → 3.000 |
| 568 ikinci iadede susulmaz | 1 | OG gecikmiş susulmalı → 0 |
| 569 S-258-78 kutusunda susulmaz | 3 | ZS Değersiz adımı susulmalı → ret |

## 3. Eski kâhinin kırmızısı (taban ağacı `git archive 5a69c5bf6`)
**Değişen senaryolar:** 66 dosyanın 66'sı kırmızı; 593 değişen beklenenin 592'si eski modelde farklı. "Zaten doğruydu": 1.
**Yeni senaryolar (k56), cari cari** ("dil yok": eski kâhinde o işlem yok, kırmızı sayılmaz; "yazmıyor": değer farkı yok, eski kâhin bazı anahtarları susuyor ya da bilmiyor):

| Dosya | Kırmızı (eski değer farklı) | Yazmıyor | Dil yok | Zaten doğruydu |
|---|---|---|---|---|
| k56-01 | — | — | IA IB IS IG IC ID IE IF IH II IJ IV IW | — |
| k56-02 | — | — | IQ IR | — |
| k56-03 | — | — | RA RB RC RD RE RF | — |
| k56-04 | MA MD | MB MC ME MF MG MK ML | MH MI | — |
| k56-05 | — | DA DC DD DE DF DP DH DK | DB DG DI DL | — |
| k56-06 | — | EC ED | EA EB GA GB | — |
| k56-07 | — | EG EH EI JC | EE EF JE JF | — |
| k56-08 | YA PE PA PB JD | YC YE JA JG JH | — | — |
| k56-09 | — | YA YC YE PE PA PB JA JD JG JH | — | — |
| k56-10 | KB | KA KC | — | — |
| k56-11 | HB HE | — | HA HC HF HG HH HI | — |
| k56-12 | — | BA BB BC BD BF | — | — |
| k56-13 | WE WF WG WH WI WJ WL WM | — | WA WB WC WD WK WO | — |
| k56-14 | ZA ZB ZC ZD ZE ZF ZG ZI | — | — | ZJ ZS |
| k56-15 | MM+MT+MD (mizan) | — | — | — |
| k56-16 | OA OD OE OF | OB | — | OG |
| k56-17 | — | OC | — | — |
| k56-18 | GD GE | GC GF GG GH | — | — |

Toplam: kırmızı 33, yazmıyor 49, dil yok 47, zaten doğruydu 3.

## 4. S-258-146 (senaryo DEĞİL; önce elle, sonra model)
| Örnek | Elle: bakiye (borcumuz) | Model | Elle: gider | Model |
|---|---|---|---|---|
| 1 | 2.000 | 2.000 | 2.000 + 4.000 | 2.000 + 4.000 |
| 2 | 7.000 | 7.000 | 7.000 + 11.000 | 7.000 + 11.000 |
| 3 (iki işaretleme sırası) | 10.000 | 10.000, 10.000 | 0 + 2.000 + 4.000 | aynı, iki sırada da |
| 4 | 0 | 0 | 2.000 | 2.000 (bakiyeden okundu) |

## 5. KULLANICIYA SORULMALI
**İndirim yapılmış satışın malı geri gelince müşteri, hiç ödemediği indirim kadar alacaklı çıkıyor. (Uç durum değil)**
12.000 TL'lik taksitli satışa 1.200 TL pazarlık indirimi yaptınız. Müşteri malın tamamını geri getirdi; iade fatura fiyatıyla (12.000) düşüyor.
| | Hiç ödememişti | 10.800'ün hepsini ödemişti |
|---|---|---|
| **A (öneri):** program durur: "Önce indirimi silin". Silinip iade girilince | borç 0 | alacağı 10.800 |
| **B:** iade kabul edilir, sığmayan indirim kendiliğinden küçülür | borç 0 | alacağı 10.800 |
| **C:** böyle kalsın | alacağı **1.200** | alacağı **12.000** |

Girdide iki söz var: "Mal iadesinde ret yoktur" (§1) ve "Taksit indiriminden sonra müşteri alacaklı çıkmaz" (§8k; örneklerinde iade yok). Kâhin bugün C'yi hesaplar; senaryo kurulmadı, üretici bu hâli üretmez. Kodu yazan için: indirimden önceki iadenin adedi sonradan büyütülünce de aynı durum çıkar.

## 6. BAŞ MİMAR GÖRSÜN
- **Y56-31:** KS53-1'in susması, en az iki işaretli Gider Ödemesi varken kalktı (9k: "hangi sırayla işaretlerseniz işaretleyin aynı sonuç çıksın"; alınan para EN SON). Tek işaretli ödemede aynen susar. 9k yorumundaki "cariden para alınmamışsa sıra sonucu zaten değiştirmez" cümlesi S-258-146'nın (3)'üyle uyuşmuyor; kural o caride de uygulandı.
- **Y56-27:** "ödenmiş kalem yeniden açılmaz" genel okundu; SK-17'nin susması (S109 = C) bütünüyle kalktı.
- **Üç ve daha çok kartlı müşteride**, iadeden sonra karttan alınan para iadeyle boşalmış parayı yerinden ediyorsa model susar (girdi §8b: "üç iş bir aradayken serbest kalan paranın yeri" KURULMAZ).
- **Elle düzeltme:** k56-08 / 09'da PA ve PB'nin 7 Şubat Gecikmiş'i 700 / 500 yazılmıştı; 6 Şubat taksiti geçmiş sayılınca 1.000 / 800. Model görülünce fark edildi, hesap yeniden elle yapıldı.

## 7. DENENMEYEN
Programa karşı hiçbir koşu yok. Alıştan iadenin simetriği; indirimli kartın / indirim satırının başka cariye taşınması; taksite sonradan bölünen borcun Değersiz'i (§9b); faturada ödenmiş + Değersiz + iade birlikte; §8b (1); açık hesaba çevrilmiş faturanın sonraki hesabı; rastgele k56'da dönem kilidi; yılı devredilmiş ikiz (yalnız "devir eşi" satırı). Tam mutasyon ve tohum taraması ana oturumun.
SONRAKİ SÜRÜME: eski motorun bütün carilerde yerini yeniden yürütmeye bırakması (iç düzen).

## 8. Okunan dosyalar
Girdi dosyaları (kahin-bakim-1, 2, 3-girdi), görev metni, `test/bagimsiz/cari/` (model, üretici, öz test, KARARLAR, senaryolar), bu klasördeki önceki kâhin raporları.
**Kural kaymaları:** (1) `git show f2e17b0c7 --stat` çıktısında o commit'in iletisinin GÖVDESİ istemeden göründü (iki yönlü müşteri sınamalarının sayıları; kural metni değil); hiçbir beklenen ondan alınmadı. (2) `YAPIM-ASAMASI.json`'un yalnız boyutuna bakıldı, içeriği okunmadı. Program kodu, programın testleri, `kos.mjs` ve sürücü açılmadı, koşulmadı.

## 9. Fark listesi
Girdiyle açıklanmayan fark: 0. Her satırın eski değeri senaryonun `eskiBeklenen` alanındadır. Elle tabloda yer almayan model çıktısında da değişenler aynı carilerdedir; yeni yazılan `taksit<n>:kalan` satırları (Y56-21) ve kartlı, alışlı carilerin fatura açıkları (Y56-7) buna eklenir. Yeni beklenenler: k56-01 … k56-18 (33 dosya, 3.743 hücre).

**Değeri değişen elle beklenenler (85; TL):**
| Senaryo | Anahtar | Eski | Yeni | Karar |
|---|---|---|---|---|
| d19-c5-s92-okuma-ayrisan | `k1:hareket:n5a:kalan` | 0,00 | 300,00 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:hareket:a1a:kalan` | 0,00 | 300,00 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:cari:A1:acikToplam` | 0,00 | -300,00 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:cari:A1:acikEsitBakiye` | hayır | evet | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:hareket:a2a:kalan` | 0,00 | 300,00 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:hareket:a4b1:kalan` | 200,00 | 300,00 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:takvim:hareket:a4b1` | 200,00 (alacak) | 300,00 (alacak) | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:takvim:hareket:a4o` | 100,00 (alacak) | yok | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:hareket:a6a:kalan` | 0,00 | 300,00 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:takvim:cariKalemSayisi` | 0,04 | 0,06 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:projeksiyon:cari` | 0,04 | 0,06 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:takvim:cariToplam:A1` | yazılmaz | -300,00 | S-258-133 |
| d24-c5-s97-ayni-gun | `k1:takvim:cariToplam:A6` | yazılmaz | -300,00 | S-258-133 |
| d26-c5-bakim5-susan | `k1:hareket:s9y:kalan` | 0,00 | 300,00 | S-258-133 |
| d26-c5-bakim5-susan | `k1:cari:S9:acikToplam` | -300,00 | -600,00 | S-258-133 |
| d26-c5-bakim5-susan | `k1:cari:S9:acikEsitBakiye` | hayır | evet | S-258-133 |
| d27-c5-s99-taksitli-avans | `k1:fatura:P5F:acik` | yazılmaz | 900,00 | S-258-14 |
| d33-c5-s102-s105-sinirlar | `k1:hareket:t9bx:kalan` | 0,00 | 300,00 | S-258-133 |
| d33-c5-s102-s105-sinirlar | `k1:takvim:cariKalemSayisi` | {'catal': [8, 9]} | {'catal': [9, 10]} | S-258-133 |
| d33-c5-s102-s105-sinirlar | `k1:projeksiyon:cari` | {'catal': [8, 9]} | {'catal': [9, 10]} | S-258-133 |
| d33-c5-s102-s105-sinirlar | `k1:cari:T17:gecikmis` | yazılmaz | 0,00 | S-258-122 |
| d33-c5-s102-s105-sinirlar | `k1:takvim:fatura:T17S` | yazılmaz | yok | S-258-122 |
| d33-c5-s102-s105-sinirlar | `k1:takvim:fatura:T17A` | yazılmaz | 200,00 (borç) | S-258-122 |
| d36-c5-s122-kart-odemesi | `k1:fatura:J10F:acik` | 600,00 | 300,00 | S-258-107 |
| d36-c5-s122-kart-odemesi | `k1:takvim:fatura:J10F` | 600,00 (alacak) | yok | S-258-107 |
| d36-c5-s122-kart-odemesi | `k1:hareket:j10b:kalan` | 600,00 | 900,00 | S-258-107 |
| d36-c5-s122-kart-odemesi | `k1:takvim:hareket:j10b` | 300,00 (alacak) | 900,00 (alacak) | S-258-107 |
| d36-c5-s122-kart-odemesi | `k1:vadeTakip:hareket:j10b` | 300,00 (alacak) | 900,00 (alacak) | S-258-107 |
| d36-c5-s122-kart-odemesi | `k1:projeksiyon:hareket:j10b` | 300,00 (alacak) | 900,00 (alacak) | S-258-107 |
| d42-c5-s140-s151-satis-karti-iade | `k1:cari:T7:gecikmis` | yazılmaz | 600,00 | S-258-77 |
| d44-c5-s155-s158 | `k1:cari:Y4:gecikmis` | yazılmaz | 300,00 | S-258-77 |
| d45-c5-s159-s154-s162-s163 | `k1:cari:B1:gecikmis` | yazılmaz | 300,00 | S-258-77 |
| d45-c5-s159-s154-s162-s163 | `k1:cari:B3:gecikmis` | yazılmaz | 300,00 | S-258-77 |
| d69-c5c-dkm2-2-degersiz-iptal-iade | `adim:b9i:durum` | ok | ret | S-258-27 |
| d79-c5c-s-kldk-2-kilitten-sonra-bagli-iade | `k1:fatura:SKF2:acik` | 0,00 | 300,00 | S-258-76 |
| d79-c5c-s-kldk-2-kilitten-sonra-bagli-iade | `k1:cari:S:gecikmis` | 0,00 | 300,00 | S-258-76 |
| d79-c5c-s-kldk-2-kilitten-sonra-bagli-iade | `k1:kart:KS:kalan` | 600,00 | 300,00 | S-258-76 |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | `k1:kart:K1PC:kalan` | 300,00 | 600,00 | S-258-76 |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | `k1:kart:K2PC:kalan` | 900,00 | 600,00 | S-258-76 |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | `k1:kart:K1PD:kalan` | 200,00 | 500,00 | S-258-76 |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | `k1:kart:K2PD:kalan` | 900,00 | 600,00 | S-258-76 |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | `k3:kart:K1PC:kalan` | 300,00 | 600,00 | S-258-76 |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | `k3:kart:K2PC:kalan` | 900,00 | 600,00 | S-258-76 |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | `k3:kart:K1PD:kalan` | 200,00 | 500,00 | S-258-76 |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | `k3:kart:K2PD:kalan` | 900,00 | 600,00 | S-258-76 |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKA:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKB:acik` | yazılmaz | 800,00 | S-258-14 |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKC:acik` | yazılmaz | 500,00 | S-258-14 |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKD:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKE:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKF:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKH:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKJ:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKA:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKB:acik` | yazılmaz | 800,00 | S-258-14 |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKC:acik` | yazılmaz | 500,00 | S-258-14 |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKD:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKE:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKF:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKH:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKJ:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKA:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKB:acik` | yazılmaz | 800,00 | S-258-14 |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKC:acik` | yazılmaz | 500,00 | S-258-14 |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKD:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKE:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKF:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKH:acik` | yazılmaz | 900,00 | S-258-14 |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-0 | `k1:fatura:FKJ:acik` | yazılmaz | 900,00 | S-258-14 |
| k50-02-c5c-kart-kalani-ve-yeni-kart-siniri-20- | `k1:fatura:F1CD:acik` | yazılmaz | 300,00 | S-258-14 |
| k50-03-c5c-kart-kalani-ve-yeni-kart-siniri-20- | `k1:fatura:F1CD:acik` | yazılmaz | 300,00 | S-258-14 |
| k50-04-c5c-kart-kalani-ve-yeni-kart-siniri-20- | `k1:fatura:F1CD:acik` | yazılmaz | 300,00 | S-258-14 |
| k55-06-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:cari:XS:gecikmis` | 50,00 | 250,00 | S-258-75 |
| k55-06-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KAXS:odenen` | 0,00 | 200,00 | S-258-75 |
| k55-06-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KAXS:kalan` | 600,00 | 400,00 | S-258-75 |
| k55-06-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KAXS:taksit1:odenen` | 0,00 | 200,00 | S-258-75 |
| k55-06-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KBXS:odenen` | 200,00 | 0,00 | S-258-75 |
| k55-06-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KBXS:kalan` | 300,00 | 500,00 | S-258-75 |
| k55-06-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KBXS:taksit1:odenen` | 200,00 | 0,00 | S-258-75 |
| k55-07-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KAXS:odenen` | 0,00 | 200,00 | S-258-75 |
| k55-07-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KAXS:kalan` | 600,00 | 400,00 | S-258-75 |
| k55-07-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KAXS:taksit1:odenen` | 0,00 | 200,00 | S-258-75 |
| k55-07-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KBXS:odenen` | 200,00 | 0,00 | S-258-75 |
| k55-07-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KBXS:kalan` | 300,00 | 500,00 | S-258-75 |
| k55-07-c5c-s-258-62-ilgisiz-eski-borc-uc-is-av | `k1:kart:KBXS:taksit1:odenen` | 200,00 | 0,00 | S-258-75 |

**Eskiden yazılmayan, artık yazılan (6):**
- d24-c5-s97-ayni-gun `k1:takvim:hareket:a1a` = 300,00 (borç) (S-258-133)
- d24-c5-s97-ayni-gun `k1:takvim:hareket:a2a` = 300,00 (borç) (S-258-133)
- d26-c5-bakim5-susan `k1:takvim:hareket:s9y` = 300,00 (borç) (S-258-133)
- d26-c5-bakim5-susan `k1:vadeTakip:hareket:s9y` = 300,00 (borç) (S-258-133)
- d26-c5-bakim5-susan `k1:projeksiyon:hareket:s9y` = 300,00 (borç) (S-258-133)
- d33-c5-s102-s105-sinirlar `k1:takvim:hareket:t9bx` = 300,00 (borç) (S-258-133)

**Kalkan beklenenler (502; karar gereği artık yazılmaz), senaryo senaryo:**
| Senaryo | Karar | Sayı | Kartlar / cariler |
|---|---|---|---|
| d30-c5-s101-bitti-kart | S-258-70 | 1 | KQ1 |
| d33-c5-s102-s105-sinirlar | S-258-122 | 1 | ["cari T17 net görünüm tanımsız", "SK-17"] |
| d34-c5-s110-kendi-borcu | S-258-71 | 5 | KE8 |
| d35-c5-s120-elle-borclar | S-258-71 | 5 | KH13 |
| d39-c5-s130-supheli-kalemleri | S-258-70 | 1 | KP2 |
| d42-c5-s140-s151-satis-karti-iade | S-258-71 | 1 | KT7 |
| d43-c5-bilinen-sinir-sus15 | girdi §7 (para dışı kapanış) | 1 | KU3 |
| d44-c5-s155-s158 | girdi §7 (para dışı kapanış) | 2 | KY2 KY5 |
| d44-c5-s155-s158 | S-258-71 | 1 | KY4 |
| d45-c5-s159-s154-s162-s163 | S-258-70 | 1 | KA1 |
| d45-c5-s159-s154-s162-s163 | S-258-71 | 30 | KA6 KA6B KB1 KB2 KB3 KB4 KB5 KB6 |
| d46-c5-s165-s118-sinir | S-258-71 | 8 | KA7 KA8 |
| d46-c5-s165-s118-sinir | S-258-70 | 1 | KQ7 |
| d53-c5-s234-kapali-kart-iade | S-258-71 | 12 | K6A KP1 KP2 KP3 |
| d54-c5-s234-acik-kart-iade | S-258-71 | 8 | KA1 KA2 KA3 L6A |
| d55-c5-s234-iade-iptal-gecikmis | S-258-71 | 3 | KB1 KB2 |
| d55-c5-s234-iade-iptal-gecikmis | S-258-70 | 1 | KB2 |
| d56-c5-s238-s240-iade-ve-secilmeyen | S-258-71 | 14 | KG1 KH1 KH2 KJ1 KJ2 KN2 KQ1 |
| d57-c5-s241-s242-duzenle | S-258-70 | 2 | KK1 KK2 |
| d59-c5-s249-s251-kendi-kart-azaltma-iadeli-duzenle | S-258-71 | 4 | KU5 |
| d60-c5-s255-s254-bagli-odeme-kartli-fatura | S-258-70 | 2 | KV4 |
| d60-c5-s255-s254-bagli-odeme-kartli-fatura | S-258-71 | 8 | KV8 KV9 |
| d71-c5c-mahsup-kilit-komsular | S-258-71 | 12 | KIK |
| d79-c5c-s-kldk-2-kilitten-sonra-bagli-iade | S-258-71 | 2 | KS |
| d80-c5c-s-kldk-2-kilit-kalkinca-sus | S-258-71 | 2 | KS |
| d81-c5c-s-k4b3-2-kilitsiz-iade-sonra-kilit | S-258-71 | 5 | KS |
| d86-c5c-s-k4b3-2-kilitsiz-iade-15-03 | S-258-71 | 5 | KS |
| d87-c5c-s-k4b3-2-kilitsiz-iade-15-04 | S-258-71 | 5 | KS |
| d95-c5c-ks38-3-kilitsiz-iade-02-03 | S-258-71 | 5 | KS |
| k40-09-c5c-kilit-a-kaldirilir-15-01 | S-258-71 | 1 | KM |
| k40-10-c5c-kilit-a-kaldirilir-15-03 | S-258-71 | 1 | KM |
| k40-11-c5c-kilit-a-kaldirilir-15-04 | S-258-71 | 1 | KM |
| k40-12-c5c-kilit-b-faturadan-once-15-01 | S-258-71 | 1 | KM |
| k40-13-c5c-kilit-b-faturadan-once-15-03 | S-258-71 | 1 | KM |
| k40-14-c5c-kilit-b-faturadan-once-15-04 | S-258-71 | 1 | KM |
| k40-16-c5c-kilit-c-fatura-ile-iade-arasi-15-03 | S-258-71 | 1 | KM |
| k40-17-c5c-kilit-c-fatura-ile-iade-arasi-15-04 | S-258-71 | 1 | KM |
| k42-02-c5c-ks41-2-kapsayan-kart-gorunen-kalan-siniri | S-258-71 | 5 | KM1 KM2 KM3 |
| k42-03-c5c-ks42-sus-siniflari | S-258-71 | 6 | KM4 KM5 |
| k42-03-c5c-ks42-sus-siniflari | S-258-70 | 1 | KM5 |
| k43-01-c5c-ks42-1-gorunen-kalan-kart-disi-pay | S-258-71 | 4 | KN1 KN2 |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | S-258-71 | 6 | KA1 KA2 |
| k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans | S-258-70 | 1 | KA2 |
| k43-04-c5c-ks43-2-avansli-tahsilattan-sonra-kilit-kalkar | S-258-70 | 1 | KS1 |
| k43-04-c5c-ks43-2-avansli-tahsilattan-sonra-kilit-kalkar | S-258-71 | 1 | KS1 |
| k48-06-c5c-avans-payi-kilitsiz-ve-mf-20-01 | S-258-71 | 2 | KMF |
| k48-07-c5c-kismi-kart-tahsilati-kilitli-20-01 | S-258-71 | 24 | KMA KMB KMC KMD KME |
| k48-07-c5c-kismi-kart-tahsilati-kilitli-20-01 | S-258-70 | 1 | KME |
| k48-08-c5c-kismi-kart-tahsilati-kilit-kalkar-20-02 | S-258-71 | 33 | KMA KMB KMC KMD KME |
| k48-08-c5c-kismi-kart-tahsilati-kilit-kalkar-20-02 | S-258-70 | 2 | KME |
| k48-09-c5c-kismi-kart-tahsilati-kilitsiz-20-02 | S-258-71 | 2 | KMF |
| k48-10-c5c-s-p1-ikikez-kilit-kalkar-yeniden | S-258-71 | 84 | K1PA K1PB K1PC K1PD K1PE K2PC K2PD |
| k48-11-c5c-s-p1-ikikez-kilitsiz-esi | S-258-71 | 14 | K1PA K1PB K1PC K1PD K1PE K2PC K2PD |
| k49-01-c5c-kart-kalani-alis-ve-alacak-yaz-20-01 | girdi §7 (para dışı kapanış) | 1 | EKH |
| k49-02-c5c-kart-kalani-alis-ve-alacak-yaz-20-02 | girdi §7 (para dışı kapanış) | 1 | EKH |
| k49-03-c5c-kart-kalani-alis-ve-alacak-yaz-20-03 | girdi §7 (para dışı kapanış) | 1 | EKH |
| k50-02-c5c-kart-kalani-ve-yeni-kart-siniri-20-01 | girdi §7 (para dışı kapanış) | 7 | K1CA K1CB K1CC K1CD K2BB |
| k50-02-c5c-kart-kalani-ve-yeni-kart-siniri-20-01 | S-258-70 | 2 | K1CB K1CC |
| k50-03-c5c-kart-kalani-ve-yeni-kart-siniri-20-02 | girdi §7 (para dışı kapanış) | 7 | K1CA K1CB K1CC K1CD K2BB |
| k50-03-c5c-kart-kalani-ve-yeni-kart-siniri-20-02 | S-258-70 | 2 | K1CB K1CC |
| k50-04-c5c-kart-kalani-ve-yeni-kart-siniri-20-03 | girdi §7 (para dışı kapanış) | 7 | K1CA K1CB K1CC K1CD K2BB |
| k50-04-c5c-kart-kalani-ve-yeni-kart-siniri-20-03 | S-258-70 | 2 | K1CB K1CC |
| k54-01-c5c-kismen-bolunmus-kartlar-20-01 | S-258-71 | 5 | K1GB K1HA K2GB K2Q |
| k54-02-c5c-kismen-bolunmus-kartlar-20-02 | S-258-71 | 5 | K1GB K1HA K2GB K2Q |
| k54-03-c5c-kismen-bolunmus-kartlar-20-03 | S-258-71 | 5 | K1GB K1HA K2GB K2Q |
| k54-04-c5c-kismen-bolunmus-kartlar-20-05 | S-258-71 | 5 | K1GB K1HA K2GB K2Q |
| k55-04-c5c-s-258-62-iki-isli-musteride-iade-26-10 | S-258-71 | 14 | K2UA K2UB K2VA K2VB K2VD K2VE K2VF |
| k55-05-c5c-s-258-62-iki-isli-musteride-iade-25-11 | S-258-71 | 14 | K2UA K2UB K2VA K2VB K2VD K2VE K2VF |
| k55-06-c5c-s-258-62-ilgisiz-eski-borc-uc-is-avans-15-07 | S-258-71 | 21 | K2YA K2YB K2ZB K3YB |
| k55-07-c5c-s-258-62-ilgisiz-eski-borc-uc-is-avans-20-01 | S-258-71 | 21 | K2YA K2YB K2ZB K3YB |
| k55-08-c5c-silinip-geri-yuklenen-kart-ve-borc-15-07 | S-258-71 | 13 | K2QE KQC |
| k55-09-c5c-silinip-geri-yuklenen-kart-ve-borc-26-10 | S-258-71 | 13 | K2QE KQC |
| k55-10-c5c-silinip-geri-yuklenen-kart-ve-borc-20-01 | S-258-71 | 13 | K2QE KQC |
