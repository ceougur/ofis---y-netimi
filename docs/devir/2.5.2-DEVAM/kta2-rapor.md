# KTA-2 raporu (taslak — iş sürerken bölüm bölüm yazılır)

SÜREN KOŞU: yok (10.12.2026; (c) G1 öneri yaması ayrı kopyada deneniyor).

## Durum
- İş 0 tasarım: YAPILDI (`docs/devir/2.5.2-DEVAM/kta2-tasarim.md`, 0514ace2e).
- (a) d81: YAPILDI (3b1b39f6b; kanıt 5edfc8b06 `docs/kanit/2026-12-10/kta2-a/`). Taban kırmızı (5 / 11 — d81, ileri taşındı, öne çekilir + iki birim testi "returnBondGate yok"), yeni yeşil 14 / 14 (UTC + İstanbul).
  KULLANICIYA SORULMALI: 2.5.1'de kilit VARKEN yazılmış (işaretsiz) iade — 2.5.1'in kendi sonucu SKF2 300 / gecikmiş 300 / kart 600-300-300, bugünkü kural SKF2 0 / gecikmiş 0 / kart 600-600-0; bugünkü davranış korundu.
- (b) KDV mahsuptan sonra değişen ay: ön denetim + ileti + birim testi YAPILDI (2701e96ec; kanıt f73525311 `docs/kanit/2026-12-10/kta2-b/`).
  BAŞ MİMAR KARARI GEREKİYOR: olgu `server/lib/devir/plan-reader.mjs`'te üretilmeli (canlı satırların okunduğu tek yer; KTA-POS'un dosyası) — öneri yaması `docs/kanit/2026-12-10/kta2-b/plan-reader-kdv.diff`; yamalı ölçümde bayat ve alış iadesi DURDURUR, önceki yıl UYARIR, temiz dosyada değişiklik yok (iki TZ).
- (c) G1: BAŞ MİMAR KARARI GEREKİYOR (kanıt 36b736b2d `docs/kanit/2026-12-10/kta2-c/`): kök neden `server/lib/ledger-opening.mjs` oldRulePinnedPlans ('ikisi de bölgede' kartı bağlı saymaz — Ana Defter için doğru; cari tarafı aynı kümeyi kullanıyor). Öneri yaması `g1-oneri.diff` (frozenInside — yalnız cari tarafı); öneride kalıcı test 7/7 iki TZ, tabanda 6/7 (G1 satırı kırmızı); (a), (b), kilitsiz değişmedi. Fikstürler `test/fixtures/kta2-g1/`.
- (d)–(g): bekliyor.
