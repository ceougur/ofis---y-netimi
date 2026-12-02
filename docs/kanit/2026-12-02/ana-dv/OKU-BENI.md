# 2.5.2 ana oturum — (c) DEVİR BİRLEŞİMİ yeniden koşusu, gerileme, hız kabulü

Birleşen işler: devir sürücüsü (t251-sur — kâhinin devir senaryolarını programın devir planıyla karşılaştırır), D4a TUR 1 (t252-d4a1-uc — devirli dosyanın kuralları;
göçler 55–59), D4b TUR 1 (t252-d4b1-uc — devir uygulayıcısı: kopyada üret → doğrula) ve ana oturumun birleşim düzeltmesi (maliyet bağsızlık taraması devir uygulama
kuralı listesini tanır).

Sınama ağacı (bellekte, /dev/shm/sa-dv): çalışma dalı 94aef13c + `git merge --no-ff` t251-sur (95276b7c) + t252-d4a1-uc (9fba0cb5) + t252-d4b1-uc (3ec4d739) +
birleşim düzeltmesi 37893ab8. Her adım `tools/kanit.mjs kos` ile (`kanit-araci/` json + günlük; `konsol/` tam çıktı; `ADIMLAR.txt`). Betikler `betik/`.

| Adım | UTC | Europe/Istanbul |
|---|---|---|
| D4a tur 1'in yeni testleri (4 dosya) | 36 / 36 | 36 / 36 |
| D4b tur 1'in yeni testleri (3 dosya) | 35 / 35 | 35 / 35 |
| ESKİ KOD — D4a tabanı (t252-d4a-taban kopyası + yeni testler + fikstürler; ders 23, 51) | 5 / 36 (14 kırmızı + 17 iptal) | aynı |
| ESKİ KOD — D4b tur 1 tabanı (t252-d4b1-taban kopyası + yeni testler + fikstür) | 0 / 35 (31 kırmızı + 4 iptal) | aynı |
| TAM `npm test` (dört parça, `--test-concurrency=1`; ders 41) | 6.631 / 6.632 (P7a 1.774, P7b 1.521, P7c 1.794 / 1.795, P7d 1.542) | — |
| tek kırmızı: maliyet bağsızlık taraması — iki işin ETKİLEŞİMİ (D4b tur 1'in uygulama kuralı listesi maliyet tablolarını anıyor, taramanın izni yalnız plan okuyucuyu tanıyordu) → birleşim düzeltmesi 37893ab8 → | 4 / 4 | 4 / 4 |
| düzeltmenin dişi (ayrı kopya, ders 23): uygulama listesinde `maliyet_kartlar` kuralı `yeniYil: "budanir"` yapıldı → | KIRMIZI 3 / 4, iletisi "maliyet_kartlar devirde yalnız 'aynen' kalabilir" (`konsol/dv-maliyet-mutant-UTC.konsol`) | — |
| Mutasyon D4a tur 1 (ajanın 13 mutantı, kendi kopyamda) | 13 / 13 | 13 / 13 |
| Mutasyon D4b tur 1 (19 mutant; M5'in deseni son kodda uyarlandı) | 18 / 19 + M5 1 / 1 = 19 / 19 | — |

Tam testin kırmızısının nedeni ve düzeltmenin dişi ayrıntısı `konsol/dv-tam-P7c.konsol.gz`, `konsol/dv-maliyet-tarama*`.

## Devir sürücüsü (devirli 69 senaryo: 2.5.1 raporunun 44'ü + muhasebe kâhininin devir bakımı 2–3'ün 25 yeni senaryosu)
| Adım | UTC | Europe/Istanbul |
|---|---|---|
| sürücü (TZ başına ayrı parça — TEST BÖLME) | 6.681 / 7.152 (310 başarısız, 161 atlanan) | 6.695 / 7.133 (277 başarısız, 161 atlanan) |
| sınıflar (`sur-ozet/sur-karsilastir.txt`; 2.5.1 raporunun SON koşusuyla senaryo senaryo) | eski 44 senaryoda SINIFLANMADI 0; yeni 25'in 14'ünde SINIFLANMADI 279 | yeni 25'in 14'ünde 246 (fark yalnız s140 — saat dilimine bağlı) |
| öz denetim (12 bozma) | 12 / 12 | — |
| yeniden üretim (2.5.1'in P-1 s127 ve R-1 rastgele-2 satırları) | program = kâhin | program = kâhin |
| kâhinin öz testi `test_model.py` | 298 / 298 | 298 / 298 |
| kilit tur 1–3 eklenince (sa-kl 67b4de43) kilitle ilgili 5 senaryo + s140 | sayılar DEĞİŞMEDİ | aynı |

Yeni 25 senaryonun SINIFLANMADI farkları (sürücüde olmayan olay türleri, eşlenmemiş red kodları, tutar farkları; s140 saat dilimine bağlı) ders 6 gereği AYRI ajanda
sınıflanıyor (SÜRÜCÜ BAKIMI 7 — iş listesi D BM-SUR7); bu birleşim onu beklemez (sürücü bir test aracı; eski 44 senaryo birebir).

## G5 GERİLEME (bütün 171 senaryo UTC; aynı sürücü; taban program 94aef13c ↔ yeni 37893ab8; betik `betik/kosc2.sh` P5a–P5c + `betik/g5-sirasiz.py`)
- Kâhin karşılaştırmasında iki program AYNI: P5a 3.799 / 3.966, P5b 3.310 / 3.631, P5c 2.156 / 2.212 (taban ve yeni).
- Program çıktısı (`gerileme.py`): devir DIŞI 102 senaryo BİREBİR; devirli 69 senaryo FARKLI → sıradan bağımsız karşılaştırma (dizi öğeleri içerikle sıralanır, rastgele kimlikler
  `<id>`, süre alanı `zamanlama` dışarıda): DEĞER farkı 0 (`sur-ozet/dv-g5-sirasiz.txt`). Farklar yalnız devir planı dizilerinin SIRASI — plan bu dizileri rastgele kayıt
  kimliğine göre sıralıyor, iki ayrı koşuda kimlikler farklı. GERİLEME YOK.

## HIZ KABUL ÖLÇÜMÜ (ders 53 (a); `betik/olc-dv.sh` + `betik/olc-dv-252.mjs` + ana oturumun kabul betiği; temiz-100k'nın her koşuda TAZE kopyası — 34.026 fatura, 61.162 kalem, 102.295 cari satırı; `flock -x`, yük ölçüm boyunca 0,34–1,78 — GEÇERLİ; iki tur; ılık ortanca ms, 5 tekrar)
| Yol (D4a tur 1'in değiştirdiği) | taban (94aef13c) tur 1 / 2 | yeni (37893ab8) tur 1 / 2 |
|---|---|---|
| Cari Tahsilat (Bu Yıl) | 1.549 / 1.441 | 1.445 / 1.244 |
| Taksit Tahsilatları (Bu Yıl) | 161 / 167 | 140 / 152 |
| Alacak Yaşlandırma | 1.973 / 1.967 | 1.912 / 1.735 |
| Kasa Hareketleri (Bu Yıl) | 750 / 867 | 776 / 843 |
| Kasa (liste, Ekim) | 930 / 713 | 747 / 843 |
| Cari Listesi (ilk 50) | 750 / 671 | 681 / 826 |
| Anlık Durum | 140 / 102 | 127 / 125 |
| YAZIM (kabul betiği): Borç Yaz #1 / #2 | 173 / 156 | 176 / 165 |
| nakit tahsilat #1 / #2 | 200 / 185 | 196 / 213 |
| Kasa Giriş | 11,5 | 11,6 |
| KART (kabul betiği) tur 1 / 2: kart tahsilatı yazımı | 937 / 1.177 | 886 / 911 |
| zil / takvim (ılık) | 293 / 258 | 299 / 282 |
| Vade Takip (ılık) | 1.470 / 1.684 | 1.908 / 1.514 |
| nakit akışı (ılık) | 4.553 / 4.524 | 4.713 / 4.179 |

Sonuç: kötüleşme YOK (farklar iki turun kendi saçılması içinde; 'olay döngüsü en çok' takılmaları tabanda da aynı — bu birleşimin getirdiği değil).

DEVİR KURU KOŞUSU (D4b tur 1'in aracı `test/devir-d4b1-hiz-olcum.mjs`; temiz-100k, K 31.12.2025, bugün 10.10.2026): toplam 43,5 sn (kopya 1,0 · plan 17,6 · arşiv 24,7 ·
yeni yıl 27,5 · değişmez 43,3 sn — birikimli); olay döngüsü en çok 128 ms (bütçe 50 ms — BİLİNEN, D4b tur 2 kısmen düzeltti); değişmez 'Hesap Bazında Devirli = Devirsiz'
102.00 (−1.086.409,65 TL) ve 108.00 (−53.479.096,07 TL) farkıyla DURDU = hesabı atanmamış banka / POS bakiyesi — kullanıcıya soruldu (S-D4B2-1), yeni bulgu değil.

## DEVİR NEDEN DURDU
D4b tur 1'in yeni durma iletileri (Önce Ön İzleme Gerekli, Ön Denetim Devri Durdurdu, Başka Bir Devir Sürüyor, Şirket Bakımda, Diskte Yer Yok, Devir Denetimi Tutmadı …) ve sürücü
çıktısındaki ön denetim cümleleri ana oturumca OKUNDU — başlık / ne oldu / neden / ne yapmalı / nereye / güvence; Türkçe; iç kod yok. Ekran yok (yalnız yönetici API'si — D5).

## KÂHİN ↔ PROGRAM (CI'nin adımları, birleşimden önce yerelde — UTC)
| Adım | Sonuç |
|---|---|
| `npm run test:kahin-defter` (UTC) | 187 / 187 |
| `npm run test:kahin-cari` (UTC) | 29.211 / 29.211 (7 bilinen sınır dahil); yapım aşaması listesi DEĞİŞMEDİ — 507 kayıt, yeni kayıt yok (`konsol/dv-kahin-cari.konsol`) |

## DENENMEYEN / NOT
- Windows: birleşimden sonra CI'de okunur (D4a tur 1 dosya taşıyan / silen göç ve yedek yolu içeriyor — ders 48).
- Hız ölçümünde 1 M satır yok (D4b tur 2'nin ölçüm planında).
- Mutasyon D4b tur 1 yalnız UTC (ajan iki TZ koştu).
