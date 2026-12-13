# 2.5.3 P5 — İkinci devir: önceki yılın dönem sonucu — RAPOR (taslak)

ANA YANIT HAZIR: db76df4aa (kod + test), kanıt c81765acd (17:32 UTC) — yedek dalı claude/ajan-253-p5

SÜREN KOŞU: mutant koşuları (M1–M6) — başlangıç 17:33 UTC, kanıt docs/kanit/2026-12-13/p5-mutant-*

## Değişen gözlenebilir davranış (önce → sonra)
- Yıl Sonu Devri (ikinci ve sonraki devir), dönem kârı / zararıyla devredilmiş bir yıldan sonra: ÖNCE 'Devir Denetimi Tutmadı' — "arşivin dönem kârı / zararı beklenenden farklı çıktı.
  Fark: Arşivde 590 / 591 Dönem Net Kârı / Zararı: beklenen alacak yönünde 1.200,00 TL, bulunan alacak yönünde 6.200,00 TL." (V1) → SONRA devir tamamlanır; 2027 arşivi ve 2028 Devir Açılış
  Fişi 590 = 6.200,00 alacak (5.000 önceki yıl açılışından + 1.200 bu yılın sonucu).
- Başka hiçbir sayı değişmez: açılış fişi, arşiv / yeni yıl Mizan'ı, Bilanço, Gelir Tablosu, Devir Raporu satırları eski kodla aynı (V0, iki TZ, özet satırının md5'i dört koşuda aynı).
- İleti metni değişmedi (iletiler.mjs'e dokunulmadı); durduğunda 'beklenen' artık önceki yıl açılışını ve yıl içi fişleri içerir.
