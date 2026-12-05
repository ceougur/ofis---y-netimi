# 2.5.2 D4c TUR 2 — Rapor (TASLAK — bölümler tamamlandıkça commit edilir)

SÜREN KOŞU: 100 bin satırlık veride Yenile kabulü + hız (yeni kod, UTC) — `flock -x olcum.lock`, betik not defterinde `d4c2/hiz.sh` + `d4c2/olc-d4c2.mjs`.

Dal: `claude/ajan-252-d4c2` (taban `t252-d4c2-taban` = 361f50fd5). Görev metni: `docs/devir/2.5.2-DEVAM/d4c2-istem.txt`. Tasarım notu: `docs/devir/2.5.2-DEVAM/d4c2-tasarim.md`.

## 0. Özet

| İş | Durum | Commit |
|---|---|---|
| 0 (tasarım notu, yeniden üretim) | YAPILDI | eaa816c9e, 0b0f8b28d |
| Y — Devri Yenile | YAPILDI (001 Yenile bu turda reddedilir — BAŞ MİMAR KARARI GEREKİYOR 1) | 25525c419 (+ sonraki ileti düzeltmesi) |
| D — D5 TUR 2'nin sunucu girdileri (1)–(7) | YAPILDI | 484fb66ac ((4) 25525c419'da) |
| B1 — devir kalemine bağ düzeltmede korunur | YAPILDI | b2af959b3 |
| B5 — Açık Faturalar devirli = devirsiz | YAPILMADI → D4c TUR 3 | — |
| K | YAPILMADI → D4c TUR 3 | — |
| G | DÜŞÜK-2, DÜŞÜK-3 YAPILDI; kalanı → D4c TUR 3 | b2af959b3 |

(Bölümler aşağıda doldurulur.)
