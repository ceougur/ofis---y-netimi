# dk-a611 — D4a TUR 6–11 birleşimi + BM-CI-3 DAR KONTROL — taslak

## Kapsam doğrulaması
- Ağaç: `git reset --hard t252-a611-birlesim` → HEAD 5fee720e3 (t252-a611-birlesim); öncesi t252-a611-oncesi = 0c8606f76.
- Fark (belge dışı): 90 dosya, +4719 / −353; ürün kodu 28 dosya (server 27, client 1).
- (e) client/assets/hof-report-center.js birleşimde 1be55d8c7 (BKT-3 öncesi) ile BAYT BAYT AYNI (`git diff 1be55d8c7 t252-a611-birlesim -- client/assets/hof-report-center.js` boş); hof-core.js / hof-live.js BKT-3'ün hâlinde (beklenen — dokunulmadı). `center.failed` başka yerde okunmuyor.
- (B) BM-CI-3: `git diff 66e52fdeb 6adc425a8 -- test` yalnız iki e2e'nin clickDay yardımcısı (locator.waitFor visible + locator.click position).
- Ortam (başlangıç): yük 2,34 / 4 çekirdek, bellek boş 3 GB (kullanılabilir 7 GB), disk boş 4,0 GB (5 GB sınırının ALTINDA — büyük veri yalnız /dev/shm'de).

## Okunan dosyalar (bağımsızlık denetimi)
- CLAUDE.md (oturum yükü), docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md (tamamı), görev metni dk-a611-istem.txt (tamamı).
- docs/devir/DEVIR-PLANI.md: OKUNMADI (bağlam bütçesi; karar metinleri görev metninde AYNEN verildiği için yalnız onlar ölçüt alındı).
- Ürün farkı (git diff, tamamı okundu): client/assets/hof-report-center.js, server/lib/{accounts, finance-report, general-ledger (fark), integrity (fark), ledger-opening, migrations (60–63), obligation-input, receivable-aging, stock-valuation}.mjs, server/lib/bank/{accounts, collections}.mjs, server/routes/{accounts, cheques, ledger, report-center}.mjs; server/lib/devir/iletiler.mjs (fark, kısmen), kurallar.mjs.
- Bağlam için kodun kendisi: server/app.mjs (resetData + MOVEMENT_TABLES / CARD_TABLES / KEEP_SETTINGS), server/routes/companies.mjs (sıfırla ucu), server/routes/whatsapp.mjs (alıcı listesi), server/lib/devir/plan-reader.mjs (cardPricesAtCut / cutPricesOf), server/lib/integrity.mjs (LOCK_SQL), server/routes/stock.mjs (unit_price yazan yollar — grep).
- Test yardımcıları (yalnız kurulum için): test/banka-210-ortak.mjs, test/helpers.mjs, test/fixtures/devir-d4b1-ortak.mjs, devir-d4b2-ortak.mjs, devir-d4a-yeni-yil.mjs (baş), test/devir-d4a6-kayit-tahsilati.test.mjs, test/devir-d4a6-kdv-ozeti.test.mjs (kurulum kısmı).
- AÇILMADI: düzeltme ajanlarının görev metinleri / raporları / tasarım notları, docs/kanit/**, not defterindeki ana-* / k252-* / d4a* / dy* klasörleri, KAYIT dosyası, kâhin model kodu, docs/erp/BILANCO.md, öbür worktree'ler.
