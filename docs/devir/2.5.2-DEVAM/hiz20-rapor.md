# 2.5.2 A 20 (H1) — Hız: devir ön izlemesi + takaslı devrin ana iş parçacığı — RAPOR TASLAĞI

Taban: t252-hiz20-taban (e8defbaef). Yedek dalı: claude/ajan-252-hiz20. Kopyalar /dev/shm/hiz20-*, not defteri scratchpad/hiz20/.

## SÜREN KOŞU
- 05.12 00:2x UTC — veri hazırlığı (`hazirla.sh`: temiz-100k → /dev/shm/hiz20-hazir; programın kendi uçlarıyla taslak sil + KDV mahsubu 72 ay — D4a TUR 13'ün 100 bin hazırlığıyla aynı; K = 31.12.2026, bugün 10.01.2027).
  SONUÇ (00:55 UTC): çıkış 0 — 424 taslak silindi (0 başarısız), KDV mahsubu 51 ay yazıldı (D4a TUR 13 ile aynı: 51), ön izleme done, DURDURUR yok; süre 34 dk (çoğu ana oturumun özel ölçüm kilidini bekleyerek).
  NEDEN: tabanda 100 bin temiz veride K = 31.12.2025 ile takaslı devir ön denetimde DURUR (2 neden — KDV mahsubu yapılmamış aylar, S-D4A2-1 / S-D4A8-2); BM-F-HIZ ölçümünün (K = 31.12.2025) düzeni bu tabanda koşmaz.

## ÖLÇÜM DÜZENEĞİ
- `test/devir-hiz-olcum.mjs` (yeni; .test.mjs değil): istemci AYRI iş parçacığında (yanıt ayrıştırması ana iş parçacığının ölçümüne girmez — üretimde istemci tarayıcı); aşamalar iş parçacığının adımına göre adlandırılır; 30 ms üstü her durma zamanıyla; PROFIL ile ana iş parçacığının CPU profili.
- `test/devir-hiz-profil-coz.mjs` (yeni): profilin meşgul dilimlerini (≥ eşik) depo çerçevesine göre özetler.
- `test/devir-hiz-hazirlik.mjs` (yeni): veri hazırlığı.
