# Muhasebe kâhini bakım 27 (kb1m) — rapor
Taban `379088ebc`; dal `claude/ajan-258-kb1m`; 31.12.2026.

## Sonuç
İki karar modele işlendi. Aynı gün Şüpheli Alacağa Al'dan önce yazılmış faturasız nakit / havale / POS artık o kaydı kapatmaz (400 / 0). Devir ekstresinin Borç ve Alacak Toplamı satırları Al ile Şüpheliden Çıkar'ı saymaz (3.600 / 1.250; ikizi 3.600 / 750). Öz test 527 / 527. Var olan 5 senaryonun beklenen dosyası değişti, hepsi girdiyle açıklanıyor; 5 yeni senaryo. Ayrıntı: `test/bagimsiz/muhasebe/README.md` "Kâhin bakımı 27 / K-D 15".

## Sonucu verilmeyen örnekler (elle; kuruşsuz TL)
- Örnek 3 (şüpheli / gecikmiş / bakiye): 150 nakit 0 / 850 / 850 · 250 havale 0 / 600 / 600 · Al 600 → 600 / 0 / 600 · 80 nakit 520 / 0 / 520 · Değersiz 520 → 0 / 0 / 0. Normal = gecikmiş. Hiçbiri reddedilmez; Al 600,01 ve Değersiz 520,01 reddedilir.
- Örnek 4: şüpheli 300, gecikmiş 0, bakiye 300.
- Ekstre ikizi: Borç 3.600, Alacak 750, bakiye 2.850; fark yalnız 500 (Değersiz).

## Tabana göre değişen beklenenler (tam liste)
| Senaryo | Alan | Eski → yeni | Karar |
|---|---|---|---|
| s52 C3 (girdi: kart 3.000 → 2.500; kuruş) | 120 / 128 | 3000 / 500 → 2500 / 1000 | S-258-11 |
| s52 C3 | g3 gecikmiş / şüpheli | 3000 / 500 → 2500 / 1000 | S-258-11 |
| s27, s204a (C1) | devir ekstresi Borç ve Alacak Toplamı | 150000 / 150000 → 0 / 0, iki satır yok | S-258-13 |
| s50 (C1), s232 (C1) | aynı | 70000 / 70000 → 0 / 0, iki satır yok | S-258-13 |

s27, s50, s204a, s232'de ekstre dışında değişen alan 0. Yeni: s240 – s244. Kalkan: yok. Girdiyle açıklanmayan değişiklik: 0. Rastgele tohumların beklenenleri değişmedi.

## Eski kâhin kırmızısı (taban kopyası, yeni elle dosyası; iki saat diliminde çıktı aynı)
Kırmızı: s52 (4), s240 (8), s241 (15: 14 beklenen + 1 değişmez), s242 (18), s243 (6), s244 (16). Neden hepsinde beklenen (s240 C1'de 300 / 100; ekstrede 305000 / 305000).
Zaten doğru (yeşil kalan): s240 C2 (örnek 2) ve C3 (çek), s241'de Al silinince sonuç ve Açık Faturalar satırları, s242'de ilk iki adım, s243 C2 (ikiz).

## Mutantlar
11 yeni (B27A – B27K), hepsi beklenen nedenle kırmızı (kb1m'in hedefli koşusu: BakimB27 + s52, s240 – s244). Metni değişen satıra bağlı 3 eski mutant yeniden yazıldı (B01, B235c, N28); üçü de kırmızı görüldü, N31, N32, N34 yine kırmızı. 568 mutantın parça denetimi geçti.

## Öz test
UTC tamamı: 527 / 527, çıkış 0. Europe/Istanbul: bütün elle senaryolar + bakım 27 birimleri 342 / 342, çıkış 0.

## KULLANICIYA SORULMALI, SONRAKİ SÜRÜME, DENENMEYEN
README bakım 27'nin son bölümünde: güncellemeden önce kilitlenmiş ay (3 şık, öneri A); kâhinde önceden var olan iki sınır; tam mutasyon ve programla karşılaştırma ana oturumda.

## Beyan
Okunan: görev metni, girdi (bölüm 3 aynı dosyada göründü, kullanılmadı), kâhinin kendi klasörü. Programın kodu, testleri, sürücü, öbür kâhinler, iş listeleri okunmadı; program koşulmadı. Kural kayması yok.
