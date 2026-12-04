# Dar kontrol dk-a611 — D4a TUR 6–11 birleşimi + BM-CI-3 (ajan raporu, AYNEN; taslak bölümleri birleştirildi)

Ajanın bildirdikleri ana oturumun yeniden üretimine kadar KANIT DEĞİL (ders 16) — sonuç iş listesi D BM-DKA611. Betikler / ham çıktı: not defteri dk-a611/ (yedek dalı claude/ajan-252-ana).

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

## BULGULAR

### ORTA-1 — Eski kuralla dondurulmuş (pinnedOld) Excel kartında Cari Mizanı ≠ Hesap Planı Mizanı 120 (kilitli dönemin içinde) — GERİLEME
- Yer: server/lib/accounts.mjs:161 (excelPaid: opened < entry.date → satır tarihi Kayıt Tarihi) ↔ server/lib/general-ledger.mjs:~606 (pinnedOld kart: B CH T Kayıt Tarihi'nde, P kendi (yükleme) gününde ayrı madde).
- Betik: dk-a611/p3-uret.mjs (v2.4.9'un GERÇEK kodu, git archive v2.4.9): 03.12.2026'da Excel'den kart yüklenir (Haziran Öğrencisi, Toplam 2.400, 4 taksit, Ödenen 600, Kayıt Tarihi 15.06.2026), sonra Dönem Kilidi 30.11.2026 (200). dk-a611/p3-oku.mjs dosyayı eski (t252-a611-oncesi) ve yeni (t252-a611-birlesim) kodda açar. Ham: p3-oku-<TZ>-<eski|yeni>.json, özet p3-ozet.out. İki TZ aynı.
- Sayılar (Borç / Alacak / Bakiye):
  - ESKİ: 30.06 ve 30.11 Cari Mizanı 2.400 / 0 / 2.400 = Hesap 120 2.400 / 0 / 2.400; 31.12 ikisi 2.400 / 600 / 1.800.
  - YENİ: 30.06 ve 30.11 Cari Mizanı 2.400 / 600 / 1.800 ≠ Hesap 120 2.400 / 0 / 2.400 (fark 600); 31.12 ikisi 1.800.
  - YENİ Cari Ekstre 01.01–30.11: kilitli dönemin içine yeni satır '15.06.2026 Excel'de ödenmiş (açılış) Alacak 600, bakiye 1.800 B' (eskide yok).
  - pinnedOld = 1, ledger_snapshot_runs 1 freeze through 2026-11-30 rule_version 2.4.9; Mutabakat Testi iki kodda da ok (fark YAKALANMIYOR).
- Kök neden: S-SUR7-2 = A taşıması cari defterde HER yüklenen kartta yapılıyor; Ana Defter ise pinnedOld kartı (S127 = A 'bir olay tek kez yazılır', donmuş eski yapı) P'yi yükleme gününde tutuyor. Pinned olmayan kartta iki defter Kayıt Tarihi'nde birleşiyor (doğru), pinned kartta ayrışıyor.
- Eski kodda: YOK (gerileme; bu farkla geldi).
- Kapsam: yalnız 2.4.9'dan (göç 53 '2.4.9' kural sabiti) gelen, Kayıt Tarihi kilit sınırından önce / yüklemesi sonra olan Excel / tablo kartları. Seyrek ama donmuş dönemde cari alt defter ↔ kebir uyuşmazlığı ve kilitli dönemin cari ekstresi değişiyor.
- Ders 59: test/devir-d4a10-sur7.test.mjs AYNI senaryoyu (Kayıt 15.06, yükleme 03.12, 30.11) kilitsiz / eski kural sabitsiz kurar — pinnedOld'u yok sayan bu kod testi geçer.
- En küçük düzeltme: accountLedger'da kart pinnedOld kümesindeyse (lib/ledger-opening.mjs oldRulePinnedPlans — Ana Defter'le AYNI yardımcı) excelPaid taşıması yapılmaz; Mutabakat'a 'pinned kartta cari = 120' denetimi ya da tarihli Cari Mizanı ↔ 120 karşılaştırması; kalıcı test 2.4.9 kodundan üretilmiş veriyle (bu betik).
- KULLANICIYA SORULMALI (para / defter kuralı — ders 43):
  - A) Eski kuralla dondurulmuş kartta 'Excel'de ödenmiş' satırı cari defterde de yükleme gününde kalır (donmuş Ana Defter'le aynı; kilitli dönemin cari ekstresi değişmez). ÖNERİ.
  - B) Kart her yerde Kayıt Tarihi'ne taşınır; donmuş dönemde Cari Mizanı ile 120 arasındaki fark Kural Değişikliği Farkı'nda gösterilir / düzeltme fişiyle kapatılır.
  - C) Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
  - Yaygın programlarda: kilitli / kapanmış dönemin alt defteri sonradan değişmez (doğrulanmış belge okumadım — hafızadan dayanak yazılmadı).
- Hedef: D4a TUR 13 (S-SUR7 işi bu birleşimde; kâhin bakımına girdi).

### ORTA-2 — Şirket Verisini Sıfırla devirli dosyada payment_openings ve vat_invoice_openings satırlarını bırakıyor — GERİLEME (yeni tablolar)
- Yer: server/app.mjs resetData MOVEMENT_TABLES (yeni tablolar listede yok); göç 60 / 63 (server/lib/migrations.mjs:1838, 1911).
- Betik: dk-a611/p1-sifirla.mjs (devirsiz + devirli iki şirket; KT-1 ödeme 10.11 1.000; S-12 satış 05.12; A-12 alış 20.12 KDV dönemi 2027-01; Aralık KDV mahsubu; 03.01.2027 KT-1 200; devir uygulanır; sonra POST /api/companies/<kod>/reset). Ham: p1.out. Kipler 'movements' ve 'all', iki TZ — dördü aynı.
- Sayılar:
  - Devirsiz: sıfırlamadan sonra hiçbir tablo satırı, mizan boş, KDV Özeti Ocak 0 satır — DOĞRU.
  - Devirli, sıfırlamadan önce: payment_openings 1, vat_invoice_openings 1, vat_openings 2; mizan 336 −1.200 … 
  - Devirli, sıfırlamadan SONRA (her iki kip): payments 0, invoices 0 AMA payment_openings 1, vat_invoice_openings 1, vat_openings 2; Hesap mizanı 191 +60, 336 −1.000, 360 −200, 519 +1.140; Ocak yevmiyesi 6 satır ('Devir · Kayıt Tahsilatı Açılışı' 336.90 A 1.000 / 519 B 1.000; 'KDV açılışı (2027-01)' 191 60); KDV Özeti Ocak 2027'de silinmiş A-12 alışının satırı ('Alış %20 matrah 300 KDV 60') duruyor, İndirilecek KDV 60, Sonraki Döneme Devreden 60. Mutabakat Testi 'ok' (yakalamıyor).
- Kök neden: devir uygulayıcısının yazdığı iki yeni açılış tablosu sıfırlama listesine eklenmedi. vat_openings (ve archive_refs) aynı aileden ve D4a TUR 12'de (BM-D4A10-1 5a) — ama 5a yalnız o ikisini sayıyor; bu ikisi listede yok.
- Eski kodda: tablolar yok (göç 60 / 63 bu farkla) → bu farkın getirdiği.
- Etki: devir yalnız sihirbazla (D5) açılacağı için bugün kullanıcıya ulaşmaz; D5'ten sonra 'sıfırla → yeniden başla' yapan kullanıcı 336.90 / 519 ve KDV Özeti'nde hayalet açılış görür.
- En küçük düzeltme: MOVEMENT_TABLES'a payment_openings + vat_invoice_openings (5a ile aynı commit'te; mümkünse 'devir_run dolu her açılış tablosu' tek listeden, devir-worker.mjs:141 / apply.mjs:224 listesiyle aynı kaynaktan). Kalıcı test p1 senaryosu.
- Hedef: D4a TUR 13 (çalışan TUR 12'ye gönderilmez — ders 46).

### DÜŞÜK-1 — WhatsApp alıcı listesi 'son ödeme' Excel açılışının yeni gününden okunur (ÖLÇÜLMEDİ)
- routes/whatsapp.mjs:141 lastPayment cari defter satırlarından ('in' / 'plan-in') — Excel'de ödenmiş satırın günü Kayıt Tarihi'ne geçince 'son ödeme' daha eski görünebilir. Sayı ölçülmedi → DOĞRULANMADI; SONRAKİ SÜRÜME.

YÜKSEK YOK.

## Devirsiz eşdeğerlik — v2.5.1'in GERÇEK verisi (a)
- Betik dk-a611/p2-v251-esdeger.mjs, karşılaştırıcı p2-karsilastir.py; fikstür test/fixtures/d4a6-v251 (v2.5.1 koduyla üretilmiş), saat 05.01.2027; 294 anahtar (bütün Rapor Merkezi raporları × 4 dönem, hesap gerektirenlerde ilk 12 cari, bütün cari kartları, Ana Defter, Mutabakat, Vade Takip, Stok, Evrak, KDV Mahsup ön izlemesi 2026-12). Ham: /dev/shm JSONL (silindi), fark dökümü p2-fark.out.
- UTC: 291 / 294 aynı; Europe/Istanbul: 290 / 294 (ek fark Mutabakat durationMs 10 → 27 — süre alanı).
- Üç fark, üçü de S-SUR7-2 = A'nın istediği: 'Excel Öğrencisi' kartının Excel'de ödenmiş satırı 20.12.2026 → 01.10.2026 (collectedOn 2026-12-20); Cari Ekstre 2026 ve Cari Hareketleri 2026'da aynı satırın tarihi / sırası. Satır kümeleri tarih dışında AYNI, TOPLAM'lar aynı (30.511,00 / 22.350,00; ekstre 2.400 / 600), koşan bakiye aynı (1.800 B). Tahsilat raporları (Cari Bazında, Taksit) değişmedi.

## Göç / şema / zincir koşuları (b)
- test/sema-kapisi-bs7.test.mjs, test/schema-map.test.mjs (4/4), test/devir-d4a6-v251-zincir.test.mjs (3/3) — yeni kodda geçti, çıkış 0 (p4.out, p4-*.out).
- Sonda 3: v2.4.9 dosyası (şema 2.4.9) yeni kodda açıldı — göçler hatasız, Mutabakat ok (p3-oku-*-yeni.err boş uyarı dışında).

## Yeni testlerin eski kodda kırmızısı (örnek)
- test/devir-d4a10-sur7.test.mjs eski kopyada (yalnız yeni yardımcılar devir-d4a9-ortak / devir-d4a7-bag kopyalandı — ders 51): 3 alt test KIRMIZI, beklenen neden: 'expected 15.06.2026 actual 03.12.2026'; Vade Takip 'expected 9000 actual 13000' (p5-eski-sur7-2.out). Yardımcı kopyalanmadan önceki koşu ERR_MODULE_NOT_FOUND (yanlış neden — sayılmadı).

## DOĞRULANMADI
- WhatsApp 'son ödeme' (DÜŞÜK-1) sayıyla ölçülmedi.
- BM-CI-3: ürünün 'odak çubuktayken yeniden çizim yok' davranışı zorlanmadı; yardımcının ürün davranışını gizlemediği kod okumasıyla (tarih yazıldıktan sonra durum ayrıca okunuyor).
- 'Tümünü Sıfırla'da stock_price_history satır sayısı okunmadı (ürünler silinir; geçmiş tablo yalnız devirde okunur — etkisi düşük beklenir).
- Göçlerin yarıda kesilme / dolu disk / kilitli dosya arızası koşulmadı; kod okuması: dördü de IF NOT EXISTS / addColumn ile eşgüçlü, store.raw içinde.

## DENENMEYEN
- Ekran (e2e) koşusu yok: İş R geri alımı yalnız bayt karşılaştırmasıyla (hof-report-center.js = 1be55d8c7); senaryo-bkt1 / bkt2 koşulmadı.
- Devirli raporların (c) tam taraması yapılmadı — yalnız p1 senaryosunun mizan / KDV Özeti / yevmiye / Mutabakat'ı; yeni testlerin yalnız biri (sur7) eski kodda koşuldu, d4a10-cari-mizani eski kopyada yardımcı eksikliğinden düştü (neden geçersiz, yeniden koşulmadı).
- Hız ölçümü yok (bu görev hata arıyor; ölçüm kilidi başka ajandaydı).
- 31 ölçülmüş yol dışı eşdeğerlik yalnız d4a6-v251 fikstüründe (tek veri seti, ~25 cari); büyük veri (temiz-100k) eski ↔ yeni karşılaştırması yapılmadı.
- Uzaklık 2 komşu taraması yalnız Excel açılış satırı (accountLedger) okuyucuları ve yeni tabloların okuyucuları için (git grep); bütün diff için değil.

## SONRAKİ SÜRÜME
- DÜŞÜK-1 (WhatsApp son ödeme günü).
- 'pos-bekleyen' iletisinin 'destek ekibine başvurun' çıkmazı — zaten S-D4A11-2 = A ile TUR 12'de.
- Mutabakat Testi'nin pinnedOld kartta Cari Mizanı ↔ 120 ve sıfırlama sonrası artık açılış tablosunu yakalamaması (ORTA-1 / ORTA-2'nin düzeltmesiyle birlikte ele alınabilir).

