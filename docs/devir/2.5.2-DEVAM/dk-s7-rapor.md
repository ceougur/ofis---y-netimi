# DAR KONTROL dk-s7 — SÜRDÜRME PLANI 7. ADIM BİRLEŞİMİ (taslak)

Kapsam: t252-s7-oncesi (476cae1d2) .. t252-s7-d (c319431b4) + 595a76c3d, 6b9b79fff, d87eea1ed.
Yöntem: bulgu yalnız betikle gerçek programda zorla üretilince yazılır; betik ve ham çıktı docs/kanit/2026-12-10/dk-s7/.

SÜREN KOŞU: yok (17:12 UTC)

## BULGULAR
(henüz yok)

## (a)–(m)
- (a) DENENDİ — a-devirsiz.mjs (yazma yolları: banka + POS 3 taksit, kasa açılışı, 4 cari, stok, satış / alış faturası, kilit öncesi / sonrası iadeler (kilit günü+57..+59), kart planı + tahsilat, POS ile ödenen fatura, POS mahsubu 06-20 / 07-20, KDV mahsubu Şubat–Mayıs, Dönem Kilidi 31.05, aynı gün tahsilat + iade (ders 31), kilitten sonra satış / stok çıkışı / tahsilat) eski (476cae1d2) ↔ yeni (c319431b4) × UTC / Europe/Istanbul; 121 uç (cari başına kart / ekstre / Rapor Merkezi ekstresi / iade arama, fatura başına ayrıntı, 64 Rapor Merkezi raporu, mizan, defter, Mutabakat, KDV, banka, mali tablolar). Adım günlükleri iki kodda AYNI (hepsi 200), farklar YALNIZ: rastgele kimlik (ettn, eventId, banka hesap kimliği), Mutabakat süresi, KDV Mahsup'ta yeni 'sirayla' nesnesi, cari kartında boş 'devirRole' alanı. Kilitli devirsiz dosyada Mutabakat iki kodda ok:true (yeni 'party:accounts-at-lock' yanlış alarm vermedi). Ham: a-kos.log, a-fark-tam.txt, a-eski-UTC.json.gz, a-yeni-UTC.json.gz.

## DOĞRULANMADI / DENENMEYEN / SONRAKİ SÜRÜME
(doldurulacak)

## OKUNAN DOSYALAR (bağımsızlık denetimi)
- docs/devir/2.5.2-DEVAM/dk-s7-istem.txt, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/DEVIR-PLANI.md (1–160), CLAUDE.md
- ürün farkı (server, client) t252-s7-oncesi..t252-s7-d
- test/devir-ktaiade-b-iade.test.mjs (baş), test/fixtures/devir-d4a-yeni-yil.mjs, test/banka-210-ortak.mjs ve test/fixtures/devir-d4b1-ortak.mjs dışa aktarımları
