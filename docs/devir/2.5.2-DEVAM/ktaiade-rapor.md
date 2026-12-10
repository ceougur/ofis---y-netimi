# KTA-IADE — rapor taslağı (adım adım; son ileti bu taslaktan)

Taban: t252-kta2-taban (2b5262568). Yedek dalı: claude/ajan-252-ktaiade.

SÜREN KOŞU: yok.

## 0 — Tasarım ve taban yeniden üretimi
- docs/devir/2.5.2-DEVAM/ktaiade-tasarim.md (commit b3a566475); ham çıktı docs/kanit/2026-12-10/ktaiade-0/ (iki TZ sayıları aynı).

## (a) S-KTAH-1 = A — commit 5b88aec29
- Gözlenen davranış: devirli dosyada Açık Faturalar'da devir satış kaleminin Kalan'ı, aynı carinin yeni yıldaki açık alış faturasıyla düşmüyor (devirsizdeki gibi belge bazında).
  Örnek (test/devir-ktaiade-a-acik.test.mjs): ≤K satış 1.200, yeni yılda açık alış 600 + bağsız tahsilat 100 → Açık Alacak önce 1.100 (X 500 + X2 600) → sonra 1.700 (X 1.100 + X2 600)
  = devirsiz 1.700. Açık Borç 600 (değişmedi). Cari bakiyesi 500 / 600, Alacak Yaşlandırma özeti, 120 = 1.100, Mutabakat — değişmedi (devirli = devirsiz).
- Değişen dosyalar: server/lib/obligation-queue.mjs (sonuçta sayılmayan `devirSide` — fatura durumu geçişinin devir kalemi Kalan'ı), server/routes/invoices.mjs (withDevirSide —
  allSettled'in iki dönüşünde entries haritasına sayılmayan alan; entries'in kendisi değişmez), server/lib/devir/open-items.mjs (devir kalemini devirSide'dan okur),
  test/devir-kta-is9-mahsup.test.mjs (Açık Alacak eşitliği geri alındı).
- Tabanda kırmızı (ayrı kopya /dev/shm/ktaiade-eski, t252-kta2-taban, yalnız yeni test): 'devirli Açık Faturalar özeti = devirsiz' — gelen [Açık Alacak 1.100, Açık Borç 600], beklenen
  [1.700, 600]. Ham: kanıt ktaiade-a-eski-UTC.
- Yeşil: UTC (ktaiade-a-UTC 10/10), Europe/Istanbul (ktaiade-a-Istanbul 10/10); yalnız (a) commit'i (5b88aec29) ayrı kopyada UTC 10/10 (ktaiade-a-yalniz-commit-UTC).
