# KTA-POS — rapor taslağı (adım adım yazılır; son hâli ajanın son iletisidir)

SÜREN KOŞU: yok (10.12.2026).

## Durum
- Adım 0 tasarım notu: 387be0e7b (docs/devir/2.5.2-DEVAM/ktapos-tasarim.md); taban yeniden üretimi: b37552c90 (docs/kanit/2026-12-10/ktapos-taban-yeniden-uretim/).
- Madde 1 (fatura peşini) + 2 (kısmi aktarım): 46a92bdd5 — test/devir-ktapos.test.mjs ilk describe (13/13 iki TZ); tabanda kuru koşu 409 'on-denetim' (13 iptal).
- Madde 5 (dürüst iletiler): bu commit — 'devri bekletin' kalktı; valörü K ve öncesinde olan tahsilatta "bankaya geçişini işleyin" (işlenince durdurmanın kalktığı sınamayla
  kanıtlı), sonrasında "beklemek bu nedeni gidermez"; ekrandan giderilemeyen türde destek cümlesi nedeniyle.
