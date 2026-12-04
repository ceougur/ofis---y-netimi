# 2.5.2 D4a TUR 11 — rapor TASLAĞI (adım adım; son ileti bu dosyanın son hâlidir)

SÜREN KOŞU: İş R komşuları (`komsu-r.sh`, 12:5x UTC başladı; kanıt `docs/kanit/2026-12-04/d4a11-r-komsu-*`) — UTC bitti, İstanbul sürüyor.

## Biten adımlar
- İş R (adcd0ccc9 + 55fca0bdb): Rapor Merkezi yenileyicisi yalnız ön izleme varken çalışır (BKT-3'ün 3 satırı geri alındı; dosya 1be55d8c7 ile aynı). Yeni e2e
  `test/e2e/senaryo-d4a11-rapor-merkezi-252.mjs` 22/22 iki TZ; tabanda 7/22 beklenen nedenlerle. BKT-3 e2e'sinin R adımı S-DKBKT3-1 = B'ye uyarlandı (ders 28).
- İş T (ccc3c67f7): `test/platform-tasinabilirlik.test.mjs` harf büyüklüğü çakışması — taban 8/8, bu tur 8/8, çakışmalı ağaç (t252-d4a10-uc) 7/8 beklenen iletiyle; iki TZ.
- İş K (579b58b3a): N2 / M10 / M11 kaynak metni uyarlandı; kuru denetim taban 39/42 → 42/42; üçü YAKALANDI iki TZ.
- İş 0: tasarım notu `d4a11-tasarim.md` (a), (e), (f), (g); B4 sınıf denemesi tabanda iki TZ aynı (sınıf farkı 6).
