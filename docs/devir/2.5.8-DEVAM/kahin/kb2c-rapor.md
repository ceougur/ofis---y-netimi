# kb2c — Cari kâhini bakımı 55 raporu (31.12.2026)

Taban `6d0894820`; dal `claude/ajan-258-kb2c`. Kural yorumu, elle tablolar, sorular: `test/bagimsiz/cari/KARARLAR.md` §67 (tekrarlanmaz).

## Sonuç
Girdinin §1, §3 ve §4'ünün bütün örnekleri modele girdi. On bir yeni senaryo var (k55-01 … k55-11, 1.000 elle sayı). Dokuz eski senaryonun elle beklentisi değişti; hepsi girdiyle açıklanır, açıklanmayan 0.
Yeni rastgele sınıf k55 modelden ayrı yazılmış simülasyonla ve ikiziyle aynı sonucu verir. İki soru kullanıcıya kaldı. Programa karşı hiçbir koşu yapılmadı.

## Değişen, yeni, kalkan beklenenler (2.5.0 kural seti)
Elle beklentisi değişenler:
| Senaryo, cari | Anahtar | Eski → yeni | Dayanak |
|---|---|---|---|
| d62 A6, A10, A21, A25, A7 | `a6d1`, `a6d3`, `a10d1`, `a10d2`, `a21d1`, `a21d3`, `a25d1`, `a7d2`, `a7d4` durum | ret → ok (`kod` satırları kalkar) | S-258-59 = A (Y55-1): bağlı 2.876,45 şüpheliden düşmez, Değersiz sınırı 3.000 |
| aynı | `k1:cari:…:bakiye` | A6, A21 3.300 → 3.176,43 · A25 3.300 → 3.176,44 · A7 3.300 → 3.276,43 · A10 2.423,55 → 2.423,53 | aynı |
| d62 A26 | `a26d1` ret → ok; `a26d3`, `s2-a26` ok → ret; bakiye 500 → 423,55 | | Y55-1 + S155 = A |
| d62 A12, A18, A19 | "SK-55" susması | kalktı | Y55-1 |
| d69 B3, B5, B14 | `b3i`, `b5i`, `b14i3` durum ok → ret; bakiye 523,55 / 0 / 523,55 → 3.423,55 / 2.900 / 3.423,55 | | Y55-1 + S155 = A |
| k50-02 … 04 BJ | `kg-BJ` ret → ok; gecikmiş 200 / 200 / 300 → 0 / 0 / 100; F2 açığı 200 → 300; K1 Alınan 300 → 400, Kalan 300 → 200; K2 yeni: 600 / 300 / 300 | | S-258-12 = A (Y55-11) |
| k54-01 … 04 NB | `K1NB:toplam` 1.000 → yazılmaz | kalktı | girdi §4 (Y55-12) |

Elle tabloda olmayan, yalnız kâhinin ürettiği satırlar (`fark.py`, klasördeki 259 eski dosyanın kâhinin dilinde olanlarının tamamı, toplam 281 değer farkı; yukarıdakiler dahil):
| Senaryo | Satır | Eski → yeni |
|---|---|---|
| d62 A6, A7, A10, A20, A21, A25 | takvim, Vade Takip, projeksiyonda borcun normal kısmı | şüphelinin azalmış hâline göre → 423,55 |
| d62 A19, A26 | aynı satırlar; cari kalem sayısı | SUS → 373,55 / 423,55; 27 |
| d62 | altı carinin `hareket:…:kalan`'ı | bakiyeyle aynı değişim |
| d69 B3, B5, B14 | fatura belge satırları (iptal edilmediği için), borcun kalanı, takvim | SUS / iptal → değer |
| d69 B6 | takvim, Vade Takip, projeksiyon | 2.899,99 → 423,55 |
| d69 B4 | aynı satırlar | 523,55 → SUS (S138 = C) |
| d73 E10 | aynı satırlar | SUS → 223,55 |
| k54-05 ST | gecikmiş ve takvim satırları (k1 … k7) | 50 → 0 (artan yeni kayda düşmez, Y55-2) |
| k54-01 … 04 NB | Alınan ve taksit Ödenen satırları | 0 → SUS |
2.4.4, 2.4.5, 2.4.6 ve 2.4.9 kural setlerinde bütün eski senaryolarda fark 0.
Üreticinin eski yedi sınıfı (tohum 1 – 3): m2 tohum 2 ve 3 dışında bayt bayt aynı. m2 Değersiz tutarını kâhinin sınırından seçer; sınır değiştiği için yalnız `tutar` alanları değişti.

## Eski kâhin kırmızısı
Tabanın kâhini, yalnız `taksitler` okuması eklenmiş ve `stok_iade_*` adımları çıkarılmış hâlde (eklenmeden k55-04 … 10 dil hatasıyla durur):
- Yeni: k55-01 12 / 65, k55-02 4 / 19, k55-03 7 / 24, k55-04 21 / 94, k55-05 20 / 94, k55-06 45 / 250, k55-07 43 / 250, k55-08 40 / 74, k55-09 40 / 74, k55-10 38 / 74, k55-11 0 / 8.
- Değişen: d62 18 / 178, d69 6 / 51, k50-02 … 04 8'er / 204, k54-01 … 04 1'er / 163. (d62 ve d69'da kalkan `kod` ve susma satırları sayılmaz.)
- Kırmızı müşteriler: TA, TC, TD, TE, TF, TG, TI, TJ · VA, VB, VD, VE, VF · XA, XS (15.07 gününde), YA, YB · QB, QC, QE, QI, QJ. QI ile QJ'nin bir bölümü "dil yok" kırmızısıdır.
- "Zaten doğruydu" diye yeşil kalan: TB, TH · UA, UB, UC, VC · RI1 … RI8, RS1 … RS8, ZA, ZB, ZC · QA, QD, QG, QH, QK · WA, WB (k55-11, çekin eski kuralı).

## Mutantlar
Yeni 548 – 554'ün yedisi de DEĞERLE, beklenen hücrede kırmızı: 548 TE Değersiz adımı (ret → ok) ve d62 A10 (ok → ret) — TA'nın gecikmişi planlanan 100 yerine SUS'a düşer (S138 = C); 549 TC gecikmiş (0 → 100); 550 VA K2 Tutar / Alınan (0 → 300); 551 XA KA Alınan (0 → 200);
552 VA K1 Alınan (300 → 0) ve XA; 553 VF K1 Alınan (0 → 200) ve QC (kart geri yüklenmez); 554 QB ve BJ (ok → ret).
d62'nin yeni sayıları 367 ve 375 numaralı eski mutantları görünmez kılmıştı; k55-11 (bağlı çek) ikisini de yeniden yakalar.

## Öz test
- Tam `oz-test.py`, UTC, tek parça, 16.26 – 16.51 arası: 34.619 / 34.619, çıkış 0; 343 mutantın hepsi yakalandı. (Önce mutant döngüsü olmadan: 34.276 / 34.276.)
- Yeni ve değişen senaryolar ile k54-05 ve d73 (22 dosya, 2.643 beklenti, susma satırları dahil): UTC ve Europe/Istanbul'da fark 0.
- Rastgele k55 (tohum başına 20 müşteri): tohum 1 – 5, iki saat diliminde 3.220 / 3.220; tohum 5 – 30'da 17.331 aynı, 22 değer susuldu, fark 0. İkiz: tohum 1 – 5'te 3.792 anahtar, fark 0.
- Rastgele sınıf bir model hatası buldu ve düzeltildi: silinmiş kart dururken yazılan iade, kart geri gelince kartı küçültmüyordu (tohum 13).

## KULLANICIYA SORULMALI
Örnekler ve şıklar KARARLAR §67'nin aynı başlığında. Bakiye ve Kalan hiçbir şıkta değişmez, yalnız kartın Tutar / Alınan'ı:
1. (Uç durum) İkinci iş 500, 300 ödenmiş, 400'lük mal geri geldi, müşterinin başka borcu yok. A (öneri): uç durum, böyle kalsın, denetlenmez · B: 100 / 100 · C: 300 / 300.
2. (Uç durum değil) 900'lük işin 600'ü taksitli, taksite girmeyen 300 aynı gün alınmış, 200'lük mal geri geldi. A (öneri): eski karar KS38-3 = A sürsün, 600 / 200 / 400 (kâhin bugün böyle) · B: yeni kural kapsasın, 400 / 0 / 400 · C: denetlenmesin.

## BAŞ MİMAR GÖRSÜN
- Önce faturaya ödeme, aynı gün şüpheliye alma, sonra fatura iptali artık REDDEDİLİR (S-258-59 = A ile S155 = A birlikte; d69 B3, B5, B14). Kullanıcının göreceği bir değişikliktir, karar metni açıkça söylemez.
- §63 Y51-6 ("borç kartın kalanından azsa geri yüklenmez") ↔ S-258-12 = A ("kart yine geri gelsin"): yenisi uygulandı. Ret yalnız borç arada başka karta alınmışsa durur (QK).
- TB, TE, TJ'nin Gecikmiş Borç'u S138 = C yüzünden yazılmaz (TB için girdinin beklediği 100 kâhince denetlenmez).
- Yorum tablosunda "NB, NP" yazıyor; NP'de indirim karttan sonra olduğundan yalnız NB değişti.
- Sürücüye üç yeni dil öğesi gerekir: `kart_ac {taksitler}`, `stok_iade_sil`, `stok_iade_geri_yukle` (§67 "SÜRÜCÜ İÇİN").

## DENENMEYEN
Programa karşı koşu (yasak); devredilmiş ikizler (dilde yok, yalnız "devir eşi" satırı); tahsilat tutarını düzeltme (dilde yok); S-258-64 ve S-258-65 (yanıt yok); kilit altında, Borçta Kalsın'la kapatılmış kartta ve şüpheli alacağı da olan müşteride iki işli iade; ana oturumun tam mutasyon ve tohum taraması.
Saf simülasyonu ve ikiz denetimini modeli yazan el yazdı: bağımsız kanıt değildir.

## Okunan dosyalar
Görev ve iki girdi (ana depodaki güncel kopya); CLAUDE.md (yüklü); önceki bakımın raporu; `test/bagimsiz/cari/` içinden KARARLAR.md (dizin ve konu bölümleri), model.py, oz-test.py, uretici.py (gereken yerler), senaryolar. Program kodu, testleri, `kos.mjs`, `BILINEN.json`, `YAPIM-ASAMASI.json`,
öbür kâhinler, iş listeleri okunmadı; program koşulmadı. CLAUDE.md bağlamda olduğundan "Açık iş" görülmüştür, kâhine girdi olarak kullanılmadı.
