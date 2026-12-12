ANA YANIT HAZIR: 3b0b4517f (yedek dalı claude/ajan-253-p0; düzeltme c4a700e15, test 685664932, kanıt 3b0b4517f) — 12.12.2026 ~05:45 UTC

# P0 — Dönem Kilidi hızı (B 268 + B 159 iskeleti) — RAPOR TASLAĞI

SÜREN KOŞU: yok (ana yanıttan sonra: tohumlu rastgele eşdeğerlik + mutantlar sürüyor)

## Değişen gözlenebilir davranış (önce → sonra)
- Dönem Kilidi'ni değiştirme (Ana Defter / Dönem Kilidi kartı, fiş kapanışıyla kilit): 2.5.2 kilit altında yazılmış iadesi olan BÜTÜN taksitli faturaların kartını
  yeniden kuruyordu; 2.5.3 YALNIZ iadelerinden birinin kurala girişi bu değişimle değişen faturaların kartını (+ aynı caride, kartı yazılan faturadan sonra gelen adayları) kurar.
  Örnek (testteki 6 aday): 31.12 → 30.11'de 6 → 5, 30.11 → 10.12'de 6 → 4, kaldırmada 6 → 5, yeniden 31.12'de 6 → 6. Para sayıları AYNI (2.5.2'nin gerçek koduyla ad ad).
- Açılış: kilit değişmediyse 2.5.2 bütün adayları kuruyordu; 2.5.3 hiçbir kartı kurmaz (yalnız tek SQL ile işaretli iadeleri okur). Program kapalıyken kilit değiştiyse
  (eski sürüm, yarıda kesilme) yalnız kurala girişi değişenler kurulur (örnek: 6 aday → 5).
- Ekranda görünen hiçbir sayı ya da metin değişmez. Hız ölçümü ana oturumda (BM-HIZ-K8-1 / olc-k8).
