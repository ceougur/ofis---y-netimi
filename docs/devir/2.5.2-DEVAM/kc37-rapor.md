# kc37 — cari kâhini bakımı 37 + muhasebe kâhini bakımı 17 / K-D 5 — RAPOR TASLAĞI (09.12.2026)

Taban `t252-d2b` (fdc1f9dd8). Yedek dalı `claude/ajan-252-kc37`.

## Durum
- [x] 0. Kural başına yorum — commit 270c2a0fa (muhasebe README "Kâhin bakımı 17 / K-D 5", cari KARARLAR §49)
- [x] 1. Model / dil eki — 268bd787f (muhasebe: İ17-1 / -2 / -7 / -10 / -13; mutantlar B151–B159, B138b / N14 hedef satırı güncellendi, B149c kaldırıldı), 39580305b (cari mutant 451)
- [x] 2. Senaryolar — muhasebe s172 / s137d güncel, yeni s174–s183 (268bd787f, d9c641091; düzeltmeler 3e77885f4, 85be5e029); cari d81 / d82 (39580305b); SÜRÜCÜ İÇİN 09a8076fa
- [ ] 3. Öz test + mutasyon
- [ ] 4. Eski kâhin kırmızısı
- [ ] 5. G3
- [ ] 6. Sorular / BAŞ MİMAR / SONRAKİ / DENENMEYEN

## Ara bulgular
- Senaryo düzeltmeleri: s175 / s177 kart `kapali` (Y9 — işaret Kartı Kapat / iptal); s182 iki yıllık arşivin bilanço değişmezi (eski modelde de) — BAŞ MİMAR'a.

SÜREN KOŞU: muhasebe hedefli mutant koşusu (MUTASYON_ARALIK=433:442, paralel 2; çıktı /root/destek-ortam/kc37-a/hedefli-muh.txt)
