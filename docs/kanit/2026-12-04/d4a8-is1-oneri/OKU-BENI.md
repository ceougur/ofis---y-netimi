# D4a TUR 8 — İş 1 (POS açılışı, BM-D4A7-1 = A) — ÖNERİ YAMASI (ürün koduna GİRMEDİ)

İş 1 dosya sınırı içinde tamamlanamadı: BAŞ MİMAR KARARI GEREKİYOR (ayrıntı `docs/devir/2.5.2-DEVAM/d4a8-rapor.md` §BAŞ MİMAR KARARI GEREKİYOR).

| Dosya | İçerik |
|---|---|
| `pos-acilis.patch` | Sınır içindeki parça: `lib/bank/pos-commission.mjs` devir tabanı (≤K satışın komisyonu yeni yılda yeniden türetilmez), `lib/devir/apply.mjs` K+1 POS açılışı (108.NN borç / 500 ters), `routes/devir.mjs` + `lib/devir/iletiler.mjs` + `test/devir-d4b2-ileti.test.mjs` 'pos-bekleyen' reddinin kaldırılması |
| `preflight-ve-d3-karma.patch` | `lib/devir/preflight.mjs` ve `test/devir-d3-ileti-tum.test.mjs`'in o anki farkı — POS parçası ('pos-bekleyen' DURDURUR'un kaldırılması) ile İş 2 (KDV) parçası BİRLİKTE; uygulanırken yalnız POS parçası alınır |
| `repair-oneri.patch` | SINIR DIŞI (yalnız deney kopyasında denendi): `lib/bank/repair.mjs` açılış onarımının (c + d) adımı ≤K (devir tabanı ve öncesi) POS satışını "kaynak satırı silinmiş" saymasın |
| `yeni-pos-temel-UTC-repair-oncesi.txt` | Onarım düzeltmesi OLMADAN yeni kod: ön izleme / kuru koşu / takas 'done', ama yeniden başlatmadan sonra 30.12 satışı 'void' (Ocak aktarımı 0; Mutabakat `pos:terminal:108.01` fark 780) |
| `deney-pos-*-UTC.txt` | Onarım düzeltmesiyle deney kopyasının sekiz POS alt durumu (04.12 04:39 UTC, UTC; sonuç rapor §7: K'de bankaya geçmemiş 6 alt durumda Ocak aktarımı hata + Mutabakat kırmızı — onarım düzeltmesi YETMEZ) |
| `betik-uret8.mjs.txt`, `kosu-pos.txt` | Deney betiği ve koşu çıktısı |
