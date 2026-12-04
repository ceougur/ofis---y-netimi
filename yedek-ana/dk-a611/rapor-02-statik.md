## Kod okuması — devirsiz dosyaya dokunan değişiklikler (a)
- lib/accounts.mjs accountLedger: Excel / tablo kartının (importId, coversBalance değil) "Excel'de ödenmiş" açılış satırı cari defterde KAYIT TARİHİ'ne taşınır (opened < entry.date ise), collectedOn = yükleme günü. DEVİRSİZ dosyada da çalışır (S-SUR7-1 / -2 = A'nın istediği). Tahsilat okuyucuları: Cari Bazında Tahsilat collectedOn okur; account-collections.mjs (Cari Listesi Tahsilat, Grup Özeti, grup raporu) plan_entries.date (yükleme günü) okur; Taksit Tahsilatları plan_entries'ten — karar metniyle tutarlı.
  - GL tarafı (general-ledger.mjs ~600): yüklenen kart TEK madde (T − P) Kayıt Tarihi'nde — AMA pinnedOld kartta (KG-5 öncesi '2.4.9' kuralıyla donmuş bölgenin iki yanına düşen kart) P açılış satırlarının KENDİ günlerinde ayrı madde. accountLedger pinnedOld'u bilmiyor → o kartta cari defter P'yi Kayıt Tarihi'ne taşırken Ana Defter yükleme gününde tutuyor (sonda 3).
  - whatsapp.mjs alıcı listesi lastPayment son 'plan-in' satırını okur — Excel açılışının günü değişince "son ödeme" seçimi değişebilir (DÜŞÜK, görünüm; ölçülmedi).
- finance-report.mjs trialBalance: yalnız `devir-<yıl>-` kimlikli satır Devir sütununa; devirsiz dosyada böyle kimlik yok (kimliği yalnız devir uygulayıcısı yazar — grep).
- receivable-aging.mjs: devir satırı yoksa sorgu AYNEN (hasDevirRows yoklaması).
- integrity.mjs: stok açılış denetimi devirRun boşsa AYNEN; evrak bağı denetimi devirFile değilse CHEQUE_BOND_SQL AYNEN; evrak satırı düzenli ifadesine `devir-cheque` eklendi (devirsizde yok).
- ledger-opening / routes/ledger / report-center KDV Özeti / stock-valuation: yeni tablolar boşsa sorgu AYNEN.
- bank/collections.mjs: archive_refs LEFT JOIN artık devirsiz dosyada da sorguda (tablo boş → shownDate = given_date).
- bank/accounts.mjs: devirCarriedAccountRun devir.years boşsa "" — devirsizde ret yok.
- routes/accounts.mjs tür değişikliği: devir denetimi kilit denetiminden önce; devirsizde assertTypeFree boş → ileti AYNEN.
- obligation-input.mjs withExtras: işaretli satır yoksa satır dizisi AYNEN (aynı nesne).

## (e) Rapor Merkezi İş R
- hof-report-center.js birleşimde 1be55d8c7 ile bayt bayt aynı; 'failed' başka yerde okunmuyor; hof-core / hof-live BKT-3 hâlinde. Kod okumasıyla karar metnine UYUYOR. Ekranda ayrıca koşulmadı (DENENMEYEN — ana oturumun İş R senaryosu 22/22).

## (f) BM-CI-3
- Yardımcı: locator.waitFor({state:'visible'}) + locator.click({position}) — Playwright tıklaması eylem anında öğeyi yeniden bulur; yarışı "yutmaz", tıklama yeni kutuya düşer (gerçek kullanıcının tıklaması da ekrandaki kutuya düşer). Yardımcı yazılan tarihin kaybolmasını gizlemiyor: tarih YAZILDIKTAN sonraki durum (state()) ayrıca okunuyor. Ürün tarafında "odak çubuktayken yeniden çizim yok" iddiası bu turda ayrıca zorlanmadı (DOĞRULANMADI).

## (d) İletiler (okuma)
- kdvMahsupsuzIletisi: dört alan + 'Verileriniz değişmedi'; yıl / ay belirtme hâli eki (yearAccusative) 2020–2030, 2000, 2100 için elle denetlendi — doğru.
- 'pos-bekleyen' ne yapmalı 2. adım "bu sürümde devir yapılamaz; destek ekibine başvurun" — ÇIKMAZ; S-D4A11-2 = A ile D4a TUR 12'de kalkacak (bu farkta bilinen).

## (b) Göçler 60–63 (okuma)
- Dördü de yalnız ekleyici: CREATE TABLE / INDEX / TRIGGER IF NOT EXISTS, addColumn (var olan sütunda atlar) — eşgüçlü; store.raw (göç başına işlem) — yarıda kesilmede göç kaydı yazılmaz, yeniden açılışta aynı göç baştan (IF NOT EXISTS). Göç 61 stock_items / updated_at yoksa tetikleyiciyi atlar; göç 62 account_entries yoksa atlar.
- Tetikleyici trg_stock_price_history devirsiz dosyada da çalışır (her fiyat değişikliğinde bir satır; başka okuyucu yok — yalnız devir plan-reader cutPricesOf). Geri yükleme / devir arşiv kopyasında updated_at değişmezse yazmaz.
- Yapılan koşular (sonda 4): test/sema-kapisi-bs7.test.mjs, test/schema-map.test.mjs, test/devir-d4a6-v251-zincir.test.mjs — sonuç rapor-03'te.
- (d) Yeni iletilerin 'nereye' hedefleri ('Banka › Hesaplar', 'Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur', 'Yönetim › Sistem › Mutabakat Testi') istemcide var (hof-bank.js:30, hof-tax.js:4).
