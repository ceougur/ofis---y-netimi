HÜKÜM: SÜRÜYOR — en az iki ORTA aday var (taslak)

B1 (ORTA adayı; Y1'e aykırı): düzeltmesiz Devri Yenile, düzeltilmeyen carinin Gecikmiş'ini değiştiriyor.
  Örnek (sabit1.mjs I1): 600 TL taksitli satış; Aralık'ta 2. taksite 200 tahsilat, 100 iade; 08.01 iade 100; 09.01 iade 50; 12.01'de 08.01 iadesi iptal. Yenile'den önce ikiz = devirli: Gecikmiş 100.
  14.01 düzeltmesiz Yenile'den sonra: ikiz Gecikmiş 100, taksitler 100 / 0 / 150; devirli Gecikmiş 50, taksitler 50 / 0 / 200.
  Kök: server/lib/devir/renew.mjs:509-535 rewriteReturnItems iadenin yazıldığı anı BUGÜN duran satırlarla kuruyor; o gün var olup sonra iptal edilen / silinen kayıt sıraya girmiyor.
B2 (ORTA adayı, nadir koşul; Y1): Yenile → kayıt defteri (sirketler.json arşiv kaydı) kaybı → program kaydı onarıyor → ikinci Yenile: Gecikmiş 300 → 0 (bozuk.mjs SAG).
  Kök: server/routes/devir.mjs:1356 devirAni = entry.createdAt; onarılan kayıtta createdAt yenileme anıdır (archives.mjs reconcile, mark.createdAt). Dosyanın devir.years[].first'i doğru anı tutuyor ama okunmuyor.

SÜREN KOŞU: sabit3, kucuk (yeni / önceki / 2.5.4), sabit1b, sabit1_eski, sabit2_eski, rast 101-…, ekran
