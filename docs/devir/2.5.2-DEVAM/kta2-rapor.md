# KTA-2 raporu (taslak — iş sürerken bölüm bölüm yazılır)

SÜREN KOŞU: d-UTC komşu koşusu (Yenile / ileti / devir 22 dosya, kendi ağacımda, başlangıç ~05:02 UTC; kanıt /root/destek-ortam/kta2/komsu/d-UTC/ → docs/kanit/2026-12-10/kta2-d/).

## Durum
- İş 0 tasarım: YAPILDI (`docs/devir/2.5.2-DEVAM/kta2-tasarim.md`, 0514ace2e).
- (a) d81: YAPILDI (3b1b39f6b; kanıt 5edfc8b06 `docs/kanit/2026-12-10/kta2-a/`). Taban kırmızı (5 / 11 — d81, ileri taşındı, öne çekilir + iki birim testi "returnBondGate yok"), yeni yeşil 14 / 14 (UTC + İstanbul).
  KULLANICIYA SORULMALI: 2.5.1'de kilit VARKEN yazılmış (işaretsiz) iade — 2.5.1'in kendi sonucu SKF2 300 / gecikmiş 300 / kart 600-300-300, bugünkü kural SKF2 0 / gecikmiş 0 / kart 600-600-0; bugünkü davranış korundu.
- (b) KDV mahsuptan sonra değişen ay: ön denetim + ileti + birim testi YAPILDI (2701e96ec; kanıt f73525311 `docs/kanit/2026-12-10/kta2-b/`).
  BAŞ MİMAR KARARI GEREKİYOR: olgu `server/lib/devir/plan-reader.mjs`'te üretilmeli (canlı satırların okunduğu tek yer; KTA-POS'un dosyası) — öneri yaması `docs/kanit/2026-12-10/kta2-b/plan-reader-kdv.diff`; yamalı ölçümde bayat ve alış iadesi DURDURUR, önceki yıl UYARIR, temiz dosyada değişiklik yok (iki TZ).
- (c) G1: BAŞ MİMAR KARARI GEREKİYOR (kanıt 36b736b2d `docs/kanit/2026-12-10/kta2-c/`): kök neden `server/lib/ledger-opening.mjs` oldRulePinnedPlans ('ikisi de bölgede' kartı bağlı saymaz — Ana Defter için doğru; cari tarafı aynı kümeyi kullanıyor). Öneri yaması `g1-oneri.diff` (frozenInside — yalnız cari tarafı); öneride kalıcı test 7/7 iki TZ, tabanda 6/7 (G1 satırı kırmızı); (a), (b), kilitsiz değişmedi. Fikstürler `test/fixtures/kta2-g1/`.
- (d) Yenile denetimi (B1): YAPILDI (8646e9be1, e604e7c0f). `renew.mjs renewDevirDiff` (takastan önce yeni yılın devir satırları = devrin denetlenmiş yeni yılı; cari / kasa / stok / kart / şüpheli / evrak / banka-POS / KDV / ödeme / açılış fişi, hesap + alt hesap + cari başına) + ileti 'yenile-denetim' (iletiler.mjs DEVIR_UYGULAMA_NEDENLERI — routes değişmeden devirUygulamaIletisi yolundan). Kabul: dar kontrolün mutasyonu (DKD2_MUT=plan) kodumda DURDU (UTC: Faturalı Cari 1.800 / 1.801; İstanbul: Düzeltilecek Cari 900 / 901), tabanda 'done' (601); mutasyonsuz iki kodda 'done', açılışlar aynı (900 / 600 / 1.200).
  YENİ BULGU (X.4 #6, program hatası, tabanda da): POS izli dosyada Devri Yenile 'yenile:mutabakat' ile duruyordu — 4. adım K'de bekleyen POS'un iz satırlarını (keepPosTrace) devrin yazdığı sanıp siliyordu. Düzeltme renew.mjs 3b (izler devrin kendi kümesiyle yeni çalışmaya işaretlenir). Kalıcı test test/kta2-yenile-denetim-252.test.mjs 2 / 2 iki TZ (108 aynı, iz 3, 519 aynı, Mutabakat yeşil).
- (e)–(g): bekliyor.
