# P00 — Belge yolları ve kanıt aracı — RAPOR (taslak; adım adım doldurulur)

ANA YANIT HAZIR: 3f51c9e79 (04:40 UTC) — madde 1 (belge yolları deseni), 2 (B 234 ata araması), 3 (B 265 atlanan grup), 7 (B 139 yayın kapısının git ortamı): kod + testler + eski kod kırmızısı; yedek dalı claude/ajan-253-p00.

SÜREN KOŞU: yok (sıradaki: B 265'in gerçek örneği — v2.5.1'in git'siz kopyası 75 → 73; madde 4, 5, 6).

## Madde tablosu (ara)
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1 Belge yolları | `docs/[0-9]*-IS-LISTESI.md`, `docs/[0-9]*-IS-LISTESI-KAYIT.md` (kanit.mjs + ci.yml) | kanit-araci (liste aynılığı + yanlış dosya + desen alt kümesi) | YAPILDI |
| 2 B 234 | ata araması sınırsız, üst sınır 500, sınırda BELİRSİZ + neden | kanit-araci-253 B 234 (4) | YAPILDI |
| 3 B 265 | TAP/spec atlanan grup sayılır, hüküm BELİRSİZ | kanit-araci-253 B 265 (5) | YAPILDI (gerçek 75 → 73 örneği sürüyor) |
| 7 B 139 | yayın + YAPIM AŞAMASI kapısının git'i GIT_* yer değişkenlerini almaz | kanit-araci-253 B 139 (2) | YAPILDI |
| 4 B 195 | — | — | SÜRÜYOR |
| 5 B 218 | — | — | SÜRÜYOR |
| 6 B 182 (a) / 190 (a) | — | — | SÜRÜYOR |
