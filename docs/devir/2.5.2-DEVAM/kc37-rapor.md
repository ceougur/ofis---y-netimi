# kc37 — cari kâhini bakımı 37 + muhasebe kâhini bakımı 17 / K-D 5 — RAPOR TASLAĞI (09.12.2026)

Taban `t252-d2b` (fdc1f9dd8). Yedek dalı `claude/ajan-252-kc37`.

## Durum
- [x] 0. Kural başına yorum — commit 270c2a0fa (muhasebe README "Kâhin bakımı 17 / K-D 5", cari KARARLAR §49)
- [x] 1. Model / dil eki — 268bd787f (muhasebe: İ17-1 / -2 / -7 / -10 / -13; mutantlar B151–B159, B138b / N14 hedef satırı güncellendi, B149c kaldırıldı), 39580305b (cari mutant 451)
- [x] 2. Senaryolar — muhasebe s172 / s137d güncel, yeni s174–s183 (268bd787f, d9c641091; düzeltmeler 3e77885f4, 85be5e029); cari d81 / d82 (39580305b); SÜRÜCÜ İÇİN 09a8076fa
- [ ] 3. Öz test + mutasyon — cari öz test iki TZ GEÇTİ; muhasebe hedefli mutasyon 9 / 9 ÖLDÜ; muhasebe öz testin ilk koşusu SenaryoHijyeni'de kırmızı (s179 sıra-tarih) → düzeltildi, yeniden koşu; tam mutasyon sırada
- [x] 4. Eski kâhin kırmızısı — muhasebe 30 testin 7'si kırmızı (iki TZ, beklenen nedenlerle); cari d81 / d82 eski modelde yeşil (kapsam eki)
- [x] 5. G3 — muhasebe elle 194 → 214 BEKLENMEYEN 0; rastgele 160 koşu, 5 farklı, hepsi açıklandı; cari 212 koşu fark 0
- [ ] 6. Sorular / BAŞ MİMAR / SONRAKİ / DENENMEYEN

## Ara bulgular
- Senaryo düzeltmeleri: s175 / s177 kart `kapali` (Y9 — işaret Kartı Kapat / iptal); s182 iki yıllık arşivin bilanço değişmezi (eski modelde de) — BAŞ MİMAR'a.
- Öz test (muhasebe) ilk koşu 16:02 / 16:04 UTC: 350 testin 349'u geçti, `SenaryoHijyeni.test_vuk_muteselsil_sira_tarih` kırmızı — s179a / s179b'de F0 (15.12) F1'den (30.12) sonra girilmişti (aynı seride geri tarih). SENARYO DÜZELTMESİ: F0 öne alındı, sayılar değişmez; kanıt `kc37-muh-oz-*-ilk`.
- Cari öz test: UTC 15:16–15:46 17746 / 17746 çıkış 0; İstanbul 15:47–15:58 17746 / 17746 çıkış 0; mutant 451 DEĞERLE YAKALANDI (10 senaryo).
- Hedefli mutasyon (433:442, paralel 2): temel 344 test 0 kırmızı; B151–B159 9 / 9 ÖLDÜ, kırmızı testler beklenen senaryolar (s137d / s172, s174a, s176a, s178a–c, s175, SSUR1 + s179a).
- G3 rastgele (160 koşu, eski ↔ yeni): 19/1, 19/1 devirsiz, 19/3, 19/3 devirsiz — yalnız `İ16-13-gecikmis` susma kaydı çıktı (İ17-1, rapor değeri aynı); 26/1 — C3'ün açık iadesi I215 (−55830) devirde "Devir Bakiyesi" yerine `iade:I215` açık kalemi (vade 08.12) (İ17-7); devirsizinde fark yok. BEKLENMEYEN 0.

SÜREN KOŞU: muhasebe öz test yeniden koşusu iki TZ (kc37-muh-oz-UTC / -Istanbul; ana oturumun ölçüm kilidini bekliyor)
