# Muhasebe kâhini bakım 28 (kb2m) — rapor
Taban `6d0894820`; dal `claude/ajan-258-kb2m`; 31.12.2026.

## Sonuç
İki karar modele işlendi. Aynı gün Şüpheli Alacağa Al'dan önce yazılmış ödeme, faturaya bağlı olsa da, bir kısmı daha eski bir şüpheli kaydı kapatmış olsa da, o kaydı kapatmaz (400 / 0). Borcunun tamamı şüphelide olan caride devir ekstresinin iki toplam satırı yazılır (1.000 / 200).
Var olan iki senaryonun beklenen dosyası değişti, ikisi de girdiyle açıklanıyor; altı yeni senaryo (s245 – s250). Ayrıntı: `test/bagimsiz/muhasebe/README.md` "Kâhin bakımı 28 / K-D 16".

## Sonucu verilmeyen örnekler (elle; TL)
| Örnek | Şüpheli / gecikmiş | Bakiye |
|---|---|---|
| §1 (2) önce 400 şüpheliye, sonra aynı faturaya 100 | 300 / 100 | 400 |
| §1 (3) eski şüpheli 300, sabah 400 ödeme, kalanın tamamı şüpheliye | 400 / 0 | 400 |
| §1 (4) iki fatura; ertesi ay Değersiz en çok 620 | 620 / 0 | 620 |
| §1 (5) 200 Al, 100 faturaya, kalanın tamamı Al | 900 / 0 | 900 |
| §1 (6) örnek 1: ödeme silinir · Al silinir · ikisi | 400 / 100 · 0 / 400 · 0 / 500 | 500 · 400 · 500 |
| §1 (6) örnek 4: ödeme silinir · Al silinir · ikisi | 620 / 100 · 0 / 620 · 0 / 720 | 720 · 620 · 720 |
| §1 (6) her geri yükleme sırası | 400 / 0 · 620 / 0 | hiç silinmemiş gibi |
| §1 (7) ertesi gün ve ertesi ay · araya bağlı 50 | 400 / 0 · 350 / 0 | 400 · 350 |

Yeni yılın ekstresi (Borç / Alacak / bakiye): §2 (3) 1.500 / 700 / 800, Ocak 250 sonrası 1.500 / 950 / 550 · (4) iki satır yok, 1.000 / 0 / 1.000 · (5) ikiz 1.000 / 200 / 800: toplamlar AYNI, tek fark kalan 800'ün normal ya da şüpheli durması · (6) 1.000 / 200 / 800, tamamı şüpheli.

## Tabana göre değişen beklenenler (tam liste; kuruş)
| Senaryo | Alan | Eski → yeni | Karar |
|---|---|---|---|
| s241 C2 | g2 şüpheli / gecikmiş | 20000 / 10000 → 30000 / 0 | S-258-59 |
| s241 C2 | 120 / 128 bakiyesi (ve ana hesap toplamları) | 10000 / 20000 → 0 / 30000 | S-258-59 |
| s227 C1 | devir ekstresi Borç / Alacak Toplamı; `ekstre_cariler` | yok → 403200 / 403200 (2026'da yazılan Değersiz); C1 listede | S-258-60 |

s241 C2'nin hesabı: 500 borç − 100 (faturaya) − 100 (faturasız) = 300, tamamı şüpheliye. s227 C1: 10.080 borç, tamamı şüpheliye, 4.032 Değersiz → 6.048 açık; iki toplam 4.032.
Yeni: s245 – s250. Kalkan: yok. Girdiyle açıklanmayan değişiklik: 0. Rastgele tohumların beklenenleri değişmedi. Üç birim testinin beklentisi de aynı kararlarla değişti (eski satır yorumda).

## Eski kâhin kırmızısı (taban modeli, yeni senaryolar; iki saat diliminde çıktı aynı)
Kırmızı: s241 (4), s245 (8), s246 (28), s247 (18), s248 (11), s249 (5), s250 (6). Neden hepsinde beklenen (300 / 100; "C1 ekstrede yok").
Zaten doğru (yeşil kalan): örnek 2, örnek 5, örnek 6'da ödemenin ya da Al'ın silinmiş hâlleri, ekstre örnek 2, 4 ve 5.

## Mutantlar
12 yeni (B28A – B28L), hepsi beklenen nedenle kırmızı (hedefli koşu: BakimB27, BakimB28 + s227, s232, s240 – s250, s52). B27E kalktı: o davranış artık kural, tersi B28C. Metni değişen satıra bağlı 8 eski mutant yeniden yazıldı (N22, B40, B61, B124, KD3-05b, B27A, B27B, B27C), sekizi de kırmızı görüldü; öbür B27 mutantları yine kırmızı. 579 mutantın parça denetimi geçti.

## Öz test
UTC tamamı: 540 / 540, çıkış 0. Europe/Istanbul: bütün elle senaryolar + bakım 27 ve 28 birimleri 355 / 355, çıkış 0. İlk UTC koşusu yük 8'in üstünde olduğu için yarıda durduruldu, sayılmadı.
Ek denetim (depoda değil): 400 rastgele aynı gün dizisi, bağımsız küçük sayaçla karşılaştırıldı: 382'si koştu, fark 0, sil / geri yükle ikiz farkı 0; 18'inde kâhin sayı vermedi (aşağıda).

## KULLANICIYA SORULMALI (Uç durum)
500 borç, sabah 100 ödeme, öğleden sonra 400 şüpheliye. (1) Ödeme silinir, boşa çıkan 100 de şüpheliye alınır, sonra ödeme geri yüklenir. (2) 500'lük fatura sonradan 450'ye düzeltilir. Bakiye her şıkta aynı: 400 ve 350.
- (A, öneri) O ödeme şüpheliden düşsün (tutar düzeltmedeki kural): (1) şüpheli 400, gecikmiş 0; (2) şüpheli 300, gecikmiş 50.
- (B) Yazım sırası aynen: (1) şüpheli 500, fazla ödeme 100; (2) şüpheli 400, fazla ödeme 50.
- (C) Uç durum, böyle kalsın (bilinen sınır).
Kâhin iki hâlde susar (değişmezi kırmızı olur); senaryo kurulmadı.

## BAŞ MİMAR GÖRSÜN
Satış formundaki peşin, faturaya bağlı ödeme sayıldı; girdide adı geçmiyor. Önceki bakımın "güncellemeden önce kilitlenmiş ay" sorusu S-258-63 = A ile kapandı ve modele girdi.

## SONRAKİ SÜRÜME
Aynı faturada faturasız ödeme, birden çok bağlı ödeme ve şüpheli kayıt birlikteyken kâhin bazı dizilerde "kuyruk yakınsamadı" diye durur (400 dizide eski kâhin 14, yeni 18; yanlış sayı yok).

## DENENMEYEN
Tam mutasyon ve programla karşılaştırma (ana oturum) · İstanbul saatinde rastgele ve eski birim testleri · kuralı kalkmış ödemenin tutarı yeniden küçültülünce (girdide yok, senaryo yok).

## Beyan
Okunan: görev metni, girdi (bölüm 3 ve 4 aynı dosyada göründü, kullanılmadı), önceki bakımın girdisi ve kâhin raporu `kb1m-rapor.md`, kâhinin kendi klasörü. Programın kodu, testleri, sürücü, öbür kâhinler, iş listeleri okunmadı; program koşulmadı. Kural kayması yok.
