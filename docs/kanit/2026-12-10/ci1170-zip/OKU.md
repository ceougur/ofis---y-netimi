# CI #1170 kapı kırmızısı — ZIP uyum testi (D BM-CI1170-1)

- Commit (düzeltme öncesi): 6b9b79fff — CI #1170 (koşu 48512961246): altı test işi yeşil; Doğrulama Kapısı kırmızı.
  Neden: Windows × Node 22 işi GitHub'ın yeni görüntüsünde (windows-2025-vs2026 20261207.335.1) koştu, `unzip` yok →
  `test/zip.test.mjs` "sistem unzip aracıyla uyumludur" ATLANDI → kapı "1 test atlandı (o platformda doğrulanmadı)".
  Windows × Node 24 ve #1169'un Windows işleri eski görüntüde (20261129.326.1; unzip var).
- Düzeltme: bağımsız okuyucu önce `unzip`, yoksa Windows'ta System32\tar.exe (bsdtar / libarchive); ikisi de yoksa ATLANIR.
- Yerel (Linux, 10.12.2026, ana oturum):
  - `zip-ve-bes-tarayici.tap`: zip + lisans-servisi-izolasyonu + platform-tasinabilirlik + yazim-duzeni + ci-kapi-listesi + kanit-araci → 77 / 77, okuyucu unzip.
  - `zip-unzipsiz-path.tap`: PATH'te yalnız node → 3 geçti, 1 atlandı (beklenen: kapı kırmızı gösterir, sessiz geçmez).
- Windows tar yolu: yalnız GitHub'da doğrulanır (ders 18) — yeni görüntüde koşan Windows işinin tanı satırında `tar.exe` + geçti, iki kez.
