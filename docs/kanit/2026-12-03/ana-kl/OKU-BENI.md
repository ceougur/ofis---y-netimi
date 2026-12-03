# 2.5.2 ana oturum — (e) KİLİT PAKETİ (tur 1–3) + SÜRÜCÜ BAKIMI 7 BİRLEŞİMİ yeniden koşusu, gerileme, hız kabulü

Birleşen işler: KİLİT PAKETİ tur 1 + 2 (2.5.1; Dönem Kilidi'nin tek borç sırası / defter rotası kuralları) + tur 3 (2.5.2; t252-kilit3-uc = d4d1ffef —
takvim / Anlık Durum kilit izi, G1–G3) ve devir sürücüsü bakımı 7 (t252-sur7-taban = 67b4de43 kilit birleşimini içerir; yeni olay türleri, öz denetim).
Sınama ağacı (bellekte, /dev/shm/sa-kl; 03.12 01:01'deki kapsayıcı yenilenmesinden sonra yerel etiket t252-kl-sinama1 = 99178663'ten yeniden kuruldu):
(c) devir birleşiminin sınama commit'i 37893ab8 + kilit tur 1–3 + sürücü bakımı 7 + üç ekran senaryosu CI / yayın / npm listelerine + yapım aşaması
listesi yeniden üretildi (99178663). Her adım `tools/kanit.mjs kos` ile (`kanit-araci/` json + günlük; `ADIMLAR.txt`); hız ölçümleri `olcum/`;
betikler `betik/` (kosk3.sh K1–K13, kosk4.sh K14–P7d, kosk5.sh S4c, kosk6.sh S4d, olc-kl.sh okuma + kabul.sh, olc-yazim3.sh temiz yazım ölçümü,
prof.sh / prof-yazim.mjs CPU profili — yalnız çözümleme).

| Adım | UTC | Europe/Istanbul |
|---|---|---|
| K1 / K2 kilit tur 1–3'ün yeni + değişen 21 test dosyası | 206 / 206 | 206 / 206 |
| K3 / K4 ESKİ KOD tur 1–3 (kilitsiz 37893ab8 kopyası + 12 yeni test + 4 fikstür; ders 23, 51) | 23 / 74 (51 KIRMIZI) | aynı |
| K5 ESKİ KOD tur 3 tabanı (t252-kilit3-taban + tur 3'ün 3 testi) | 9 / 17 (8 KIRMIZI — ajanla aynı) | aynı |
| K6 ekran senaryoları: kural farkı / bağ izi / takvim | 12 / 12 · 7 / 7 · 9 / 9 | aynı |
| K6 takvim senaryosu ESKİ tur 3 tabanında | 5 / 9 (4 KIRMIZI — ajanla aynı) | — |
| K7 mutasyon (ajanın 24 mutantı, kendi kopyamda) | 24 / 24 | 24 / 24 |
| K8 v2.5.0 gerçek kodundan sınıf testleri | 132 / 132 | 132 / 132 |
| K9 gerçek veri (D3, tohum 11) | 22 / 22 | — |
| K10 muhasebe (defter) kâhini ↔ program | 187 / 187 | 187 / 187 |
| K11 cari kâhini ↔ program — ESKİ yapım aşaması listesiyle | 29.205 / 29.339 (134 fark = listesi yenilenmemiş kayıtlar) | aynı |
| K14 cari kâhini ↔ program — YENİ listeyle (liste yeniden üretildi, elle etiketler geri yüklendi: 507 → 385 kayıt) | 29.333 / 29.333 | — |
| K15 ci-kapi listesi testi (üç yeni ekran senaryosu) | 4 / 4 | 4 / 4 |

Eski kod kırmızılarının nedenleri (günlüklerde okundu): tutar / açık kalem / lockCuts / gecikmiş farkları (kilit kuralları yok), ileti adımı düzenli ifadesi
('önce Ters Kaydet' adımı yok), `bondLockOf` / `queue.lockChainOf is not a function` (yeni işlev yok) → BEKLENEN NEDEN; eski kodda yeşil kalanlar tasarım
gereği sabitleme / denetim testleri.

## Devir sürücüsü bakımı 7
| Adım | UTC | Europe/Istanbul |
|---|---|---|
| S1 / S2 devirli 69 senaryo (TZ başına ayrı parça — TEST BÖLME) | 6.856 / 7.076 (60 başarısız, 160 atlanan) | 6.856 / 7.076 (aynı) |
| sınıflar (`ozet.json`) | AYNI 6.811 · U 45 · P 3 · K 45 · R 12 · ÖLÇÜLEMEDİ 160 · SINIFLANMADI 0 · SUSMA 0 | aynı |
| S3 öz denetim (11 bozma × 2 TZ) | 22 / 22 KIRMIZI (bozmaların hepsi yakalandı) | — |
| S4d devir DIŞI gerileme: taban sürücü (t252-sur7-taban'ın `git worktree add --detach` kopyası — ders 54) ↔ yeni sürücü, aynı program | taban 2.584 / 2.657 (17 başarısız, 56 atlanan), yeni 2.583 / 2.657 (17, 57); gerileme 101 / 102 BİREBİR | — |

S4d'nin tek farkı: s91 Cari Mizanı C1 (09.03) alacak 10,00 → 0,00, bakiye 20,00 → 30,00 = sürücü bakımı 7 raporunun beklenen s140 sonucu (UTC artık
İstanbul'la aynı), alanı alanına aynı → GERİLEME YOK. 60 başarısız = P + K + R sınıfları (sürücü bakımı 7 raporuyla BİREBİR; P-1 → S-SUR7-1, K-1 →
muhasebe kâhini bakımı, R → BM-SUR7-2). İstanbul yarısı (S2) 01:01 UTC kapsayıcı yenilenmesinde yarıda kesildi — yarım çıktı yalnız iz olarak
(`kesik0100-*`), sonuç olarak SAYILMADI; S2 baştan koşuldu.

GEÇERSİZ koşular (ana oturumun KURULUM hatası, gerileme değil — sonuç olarak sayılmadı): S4 (taban sürücü kopyası program ağacı olmadan:
ERR_MODULE_NOT_FOUND, 26 senaryo çıktısız), S4b (aynı), S4c (taban kopyası git deposu olmadan: 'v2.4.9 etiketi bu depoda yok' — ders 54'ün yasakladığı).

## Tam `npm test` (ders 41; dört parça, `--test-concurrency=1`, UTC)
İki zincir yan yana (P7a → P7c, P7b → P7d), her parça `--test-concurrency=1`; dosya listesi `npm test` deseniyle aynı (`test/**/*.test.mjs`, 743 dosya,
sıralı dörde bölündü; dört parçanın birleşimi tam liste — denetlendi: 186 + 186 + 186 + 185 = 743). Başlarken yük ≤ 2,7.

| Parça (dosya sırası) | UTC | Sonuç |
|---|---|---|
| P7a (1–186) | 01:44–01:56 | 1.792 / 1.792 GEÇTİ |
| P7b (187–372) | 01:44–02:00 | 1.528 / 1.528 GEÇTİ |
| P7c (373–558) | 01:56–02:14 | 1.815 / 1.815 GEÇTİ |
| P7d (559–743) | 02:00–02:14 | 1.577 / 1.577 GEÇTİ |
| Toplam | | 6.712 / 6.712 — 0 başarısız, 0 iptal, 0 atlanan |

## Hız kabulü (ders 47, 52, 53 (a); temiz-100k'nın her koşuda taze kopyası; özel kilit + 90 sn dinlenme + yük ≤ 2; taban = t252-dv-birlesim (f6f9f619) kopyası)
Okuma (olc-kl-252.mjs; 2 tur, sıra taban → yeni; ms; 'ılık' = ortanca):

| Yol | taban t1 | yeni t1 | taban t2 | yeni t2 |
|---|---|---|---|---|
| Takvim soğuk (ilk / olay döngüsü) | 2.532 / 2.303 | 2.464 / 2.234 | 2.383 / 2.179 | 2.528 / 2.299 |
| Takvim ılık | 315 | 243 | 235 | 239 |
| Anlık Durum soğuk / ılık | 1.994 / 98 | 2.018 / 98 | 1.918 / 100 | 2.009 / 115 |
| Cari Kartı (en kalabalık) ılık | 128 | 131 | 130 | 151 |
| Cari Listesi (ilk 50) ılık | 552 | 592 | 567 | 590 |
| Açık Faturalar ılık | 505 | 507 | 576 | 470 |
| Kilit arka işi | 2.041 | 2.536 | 2.027 | 3.049 |
| Takvim — kilitten sonraki ilk açılış (olay döngüsü) | 282 (8) | 11.078 (8) | 209 (7) | 11.492 (9) |
| Anlık Durum — kilitten sonraki ilk açılış | 120 | 1.949 | 123 | 2.181 |
| Cari Listesi — kilitten sonraki ilk açılış | 8.878 | 577 | 8.739 | 632 |

Okuma: tabanla aynı düzey (dalgalanma iki yönde, sistematik kötüleşme yok). Kilitten sonraki İLK açılışta yeni kodda Takvim ~11 sn (olay döngüsü ~8 ms —
zamanuyumsuz, ekran donmaz) ve Anlık Durum ~2 sn (soğuk maliyet kadar): kilit tur 3'ün G1 doğruluk düzeltmesinin bedeli — taban kilitten sonra BAYAT
sayı gösteriyordu; kuyruk önbelleğinin ~8,8 sn'lik yeniden kurulumu iki kodda da var (tabanda Cari Listesi öder, yenide Takvim) → BM (iş listesi D).

Yazım — TEMİZ ölçüm (olc-yazim3: 2 ısınma + 12 tekrar, taban → yeni → taban → yeni, her koşu taze kopya, özel kilit + 90 sn, başta yük 0,43):

| Yol (ms) | taban t1 | yeni t1 | taban t2 | yeni t2 |
|---|---|---|---|---|
| Borç Yaz ortanca (en az) | 137,6 (111,3) | 119,5 (110,5) | 143,2 (116,5) | 148,3 (112,3) |
| nakit tahsilat ortanca (en az) | 168,0 (132,1) | 144,8 (131,4) | 171,2 (141,2) | 176,5 (141,6) |

Yazım: en azlar aynı, ortancalar iki yönde dalgalanıyor (yeni t1 tabandan hızlı, yeni t2 yavaş) → sistematik kötüleşme YOK. kabul.sh'deki tek koşuluk
+30 ms ve yazım2'nin yeni tur 1 sıçramaları yeniden üretilmedi (ısınmasız, tek koşu). CPU profili (prof-yazim.mjs; paylaşımlı kilit, yük ~3 —
kabul kanıtı değil, yalnız çözümleme): kilit paketinin yeni işlevleri (lockNowOf, posRefundsOf, withPosRefunds, bondLockOf, lockChainOf) kapsayıcı süre
listesinin ilk 45'inde YOK; kuyruk işlevleri yenide daha düşük → yeni sıcak işlev YOK. HIZ KABUL.

## Bilinen / bırakılan
- S-K3-1, S-K3-2 (kilit — KAPAMA kuralı) ve S-SUR7-1 (Cari Mizanı tarihi — PARA kuralı) kullanıcıda; yanıta kadar program ve kâhin değişmez (ders 43).
- G2'nin 12 satırı yapım aşaması listesinde 'Kilit paketi' olarak KALIR (yayın adayında boş olmalı — yanıtla kapanır).
- Windows: CI'de okunur (ders 18).
