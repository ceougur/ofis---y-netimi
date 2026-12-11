# D4a TUR 1 — rapor (2.5.2, devir yeri; ajan d4a1)

Taban `t252-d4a-taban` (9f560d9f). Yedek dalı `claude/ajan-252-d4a1`. Tasarım notu `docs/devir/2.5.2-DEVAM/d4a1-tasarim.md` (iş 0). Ortam: yük 3–5,5 / 4 çekirdek (öbür ajanlar),
bellek boş ~9 GB, disk başta 1,5 GB (5 GB altı — geçici dosyalar /dev/shm'ye alındı, ortam değişkeni TMPDIR), sonra 5,6–7 GB.

## 1. Değişen gözlenebilir davranışlar (önce → sonra)

Hepsi YALNIZ devirli dosyada (ayar `devir.years` ya da `devir_run` dolu satır) etkilidir; devirsiz şirkette davranış AYNI (devirsiz dosyada `devir.years` yok, `devir_run` hep boş).

| Ekran / uç | Önce | Sonra |
|---|---|---|
| Her yazım yolu (cari, Kasa, stok, fatura, taksit, çek, banka, fiş defteri, Silinenler'den geri alma) — tarih ≤ devir tabanı (ör. 31.12.2026) | dönem kilidi kaldırılınca yazılırdı (200) | 409 `devir-closed`, ileti: "Hareket 31.12.2026 tarihli; bu şirketin 2026 yılı 31.12.2026 tarihinde yıl sonu devriyle arşive ayrıldı. … Yapılacaklar: (1) Kaydı 01.01.2027 ya da sonraki bir tarihle girin. (2) 2026 yılında düzeltme gerekiyorsa yönetici Yıl Sonu Devri'nden Devri Yenile ile devri yeniden yapmalı. Gidilecek yer: Ayarlar › Yıl Sonu Devri. Verileriniz değişmedi." — kilit kaldırılsa da, Şirket Verisini Sıfırla'dan sonra da |
| Kilit tabandan ileride (ör. kilit 03.01.2027, taban 31.12.2026) | — | ≤ taban → `devir-closed` (taban önce), taban < tarih ≤ kilit → bugünkü `period-locked` |
| Cari hareketi / Kasa / stok hareketi / taksit tahsilatı Düzelt ve Sil — devir açılış satırı (`devir_run` dolu, K+1 tarihli) | düzenlenir / silinirdi | 409 `devir-row`: "Bu cari hareketi 01.01.2027 tarihli devir açılış satırıdır; değiştirilemez. Devir açılış satırları yıl sonu devrinin arşivdeki kayıtlardan hesapladığı bakiyelerdir; … Yapılacaklar: (1) Açılış tutarı yanlışsa … Devri Yenile … (2) Yeni yılda bir fark kapatılacaksa ayrı bir düzeltme hareketi girin. Gidilecek yer: Ayarlar › Yıl Sonu Devri. Verileriniz değişmedi." |
| Banka › hesap › Açılışı Düzelt / hesap sil — devirle gelen açılış | düzeltilir | 409 `devir-row`; devirden SONRA açılan hesabın kendi açılışı düzeltilir (örnek: 03.01.2027 açılan hesapta 100 → 150, 200) |
| Banka işlemi Ters Kaydet / Düzelt — devir açılış olayı | — | 409 `devir-row` |
| Çek / Senet kartı — olay listesi | 'devir' türü yoktu (CHECK) | açık evrakın yeni yıldaki tek olayı "Devir" (durumu K'deki durum); geri alınmaz; evrak silme / tutar-cari-tarih düzeltme taban yüzünden 409 `devir-closed` |
| Cari Bazında Tahsilat, Taksit Tahsilatları, Cari Listesi › Tahsilat Dönemi (ekran = PDF = Excel) | devirle gelen taksit kartı açılışı "Önceden Ödenen (Açılış)" sütununa ve Taksit Tahsilatları toplamına girerdi | GİRMEZ (S-UZ-1 = A); Excel'den yüklenen açılış (devir_run boş) AYNEN dahil (03.10 kuralı; örnek: Ocak'ta 100 Excel açılışı → "Önceden Ödenen (Açılış) 100,00", "Toplam Tahsil Edilen 100,00") |
| Kasa Hareketleri / Kasa Günlük / Kasa Aylık (ve Kasa penceresinin dönem özeti) — dönem 01.01.2027'de başlıyor | devir Kasa açılışı 4.000 "Dönem Giriş"e girerdi (Devir 0) | "Devir" 4.000, Dönem Giriş 0 — devirsizle AYNI |
| Alacak Yaşlandırma — devir açık kalemi | K+1 (01.01.2027) gününden yaşlanırdı (Vade Gecikme 4 gün) | ASIL vadesinden (20.12.2026 → 16 gün) — devirsizle AYNI; dilimler aynı |
| Fatura formunun ön hesabı (calc) — tarih ≤ taban | 409 olarak düşerdi | formun sorunu olarak listelenir (iletisi aynen) |

## 2. Değişen dosyalar
- Yeni: `server/lib/devir/kurallar.mjs` (taban okuyucu, iki ret iletisi, `assertNotDevirRow`), `test/fixtures/devir-d4a-yeni-yil.mjs` (TEST YARDIMCISI), `test/fixtures/d4a1-v250/` (v2.5.0 gerçek koduyla üretilmiş dosya + üretici), `test/devir-d4a1-goc.test.mjs`, `test/devir-d4a1-taban.test.mjs`, `test/devir-d4a1-uzman.test.mjs`, `test/devir-d4a1-modul.test.mjs`, `test/devir-d4a1-kilit-izi-olcum.mjs` (ölçüm; .test değil).
- Değişen: `server/lib/migrations.mjs` (55–57), `server/lib/period.mjs`, `server/lib/ledger-vouchers.mjs`, `server/routes/invoices.mjs` (calc iletisi), `server/routes/accounts.mjs`, `server/routes/cash.mjs`, `server/routes/stock.mjs`, `server/routes/plans.mjs`, `server/routes/cheques.mjs`, `server/lib/cheques.mjs`, `server/lib/bank/vouchers.mjs`, `server/lib/bank/accounts.mjs`, `server/routes/report-center.mjs`, `server/lib/account-collections.mjs`, `server/lib/receivable-aging.mjs`.
- BEKLENTİ BİLEREK DEĞİŞTİ (göç sayısı 54 → 57): `test/donmus-defter-250.test.mjs`, `test/donmus-defter-yasam-250.test.mjs`, `test/kural-farki-kapi-disi-250.test.mjs`.
- DOKUNULMADI (dosya sınırı): `obligation-queue.mjs`, `obligation-input.mjs`, `routes/ledger.mjs`, `doubtful-gl.mjs`, `devir/plan*.mjs`, `preflight.mjs`, `report.mjs`.

## 3. Göç numaralarının son hâli
55 = G-1 (çek olay türüne 'devir'; tablo yeniden kurulur, rowid'ler aynen), 56 = G-2 (devir_run + kısmi dizin: account_entries, cash_entries, stock_moves, plan_entries, fin_events, cheque_events),
57 = G-5 (doubtful_receivables: devir_run, devir_open_minor, devir_provision_minor; plans: devir_run, devir_open_minor). 58 / 59 = G-3 / G-4 için AYRILDI, YAZILMADI (§9 BAŞ MİMAR KARARI GEREKİYOR).

## 4. TARAMA (değişen işlevlerin çağıranları — git grep)
(ayrıntı: kanıt dosyalarında komşu listesi `d4a1-komsu-*`) — `period.assertOpen / movementDate / restoreDate / assertBondOpen`: bank/accounts, collections, doubtful, pos, vouchers; routes accounts, bank-pos, cash, cheques, invoices, plans, stock, tax, trash, workspace (hepsi tabana bağlandı — TEK yer); `lockedUntil()`'ı doğrudan okuyanlar: `ledger-vouchers.mjs` (tabana bağlandı), `bank/vouchers.mjs` (Ters Kaydet tarih seçimi — ≤K olay yeni yılda yok; devir açılışı koruma ile kapalı), `routes/invoices.mjs:2896` (bağlı tahsilat kilidi — ≤K tahsilat yeni yılda yok), `routes/ledger.mjs` (YASAK dosya → TUR 2), `integrity-scan-worker.mjs`, `plan-reader.mjs` (okuma). `collectionsByAccount`: routes/accounts.mjs (Cari Listesi ekran / PDF / Excel). `reconcileReceivables`: report-center alacak-yaslandirma ve banka-nakit-akis (projeksiyon). `cash.report`: report-center kasa-* ve Kasa penceresi. `EVENT_LABELS`: routes/cheques.mjs, report-center (çek hareketleri).

## 5. Yeni testler — kırmızı nedeni (eski kod, `t252-d4a-taban`, ayrı kopya /dev/shm/d4a1-eski) ve yeşil (iki TZ)
Yeşil: `d4a1-yeni-UTC` ve `d4a1-yeni-Europe-Istanbul` GEÇTİ — 36/36, çıkış 0 (commit e12ebc8; `docs/kanit/2026-12-02/d4a1-yeni-*.log/json`).
| Dosya | Eski kod | Kırmızının nedeni (iletiden okundu) |
|---|---|---|
| devir-d4a1-goc | 7 / 11 başarısız | "CHECK constraint failed: kind IN ('receive', … 'bounce')"; "account_entries.devir_run" yok; şema 54 ≠ 57; "no such column: devir_run" |
| devir-d4a1-taban | 7 / 8 başarısız | "cari tahsilat K: 200 … expected 409" (taban yok); "server.app.period.devirBase is not a function"; geçen 1: ikinci şirket (devirsiz — eski kodda da serbest, beklenen) |
| devir-d4a1-uzman | 8 / 8 iptal (hazırlık düştü) | "table account_entries has no column named devir_run" — devir satırı alanı (G-2) yok; davranış kırmızıları mutasyonlarla (§7) |
| devir-d4a1-modul | 9 / 9 iptal (hazırlık düştü) | "table cheque_events has no column named devir_run" — aynı |

## 6. Kabul koşulları
- A: yukarıda (§5).
- B DEVİRLİ = DEVİRSİZ: test yardımcısıyla kurulan devirli dosyada uzman senaryosu + evrak / stok / kart senaryosu: Cari Bazında Tahsilat, Taksit Tahsilatları, Fatura Satış / Alış, Cari Satış / Alış, Kayıt Tahsilatları, Kasa Hareketleri / Günlük / Aylık, Banka Hareket / Günlük (Ocak özeti), Cari Listesi Tahsilat Dönemi, Çek / Senet Portföyü (açık evrak satırları), Stok (ürün ürün miktar + değer; Stok Durumu özeti), taksit kartı kalanı, uzman: açılış 6.000 / Ocak tahsilatı 1.000 / bakiye 5.000 / yaşlandırmada 16 gün → AYNI. FARKLAR AYRI SAYAÇTA (testlerde adıyla):
  (1) Alacak Yaşlandırma "Faturasız Alacak (dilimlere dahil)" sütunu: devirli 5.000, devirsiz 0 — devir açık kaleminin FATURA kökeni yeni yılda bilinmiyor (G-4 arşiv başvurusu yazılmadı) → TUR 2 / D4b (§9); dilim, gecikme, toplam AYNI.
  (2) Cari bakiyesi: ≤K kayıtlı taksit kartının "Taksit Planı" satırı yeni yılda hâlâ borç üretiyor, devrin cari açılışı kartın K kalanını zaten içeriyor → müşteride kart kalanı (800) kadar fazla — TUR 2 'kart → net pay / ≤K kaynaklı türetme kapalı' (tek borç sırası / defter rotası tarafı).
  (3) Çek / Senet Portföyü: kapanmış ≤K evrak (tahsil edilmiş, ödenmiş) yeni yılda listede yok — G3 sınıflaması (KABUL; arşivde görünür), fark değil.
  D3'ün gerçek veri üreteci (t7, t11, t23 × iki TZ) üzerinde karşılaştırma YAPILMADI → DENENMEYEN (§12).
- C şema kapısı, geri yükleme, eski sürüm zincirleme göç: v2.5.0 gerçek dosyası (54) → 57: olaylar rowid'leriyle (geri alınan olayın boşluğu dahil) aynen, dizinler yeni dosyadakiyle aynı, kilit aynı, Mutabakat yeşil, evrak durumları ve olay sayıları aynı, göç öncesi yedek alındı, yeniden açılışta göç koşmaz. Şema kapısı ve geri yükleme testleri komşu koşusunda (§8).
- D mutasyon: §7. E komşular: §8. F ileti: iki yeni ret iletisi `iletiDenetimi` ile testte temiz (iç kod / İngilizce / ISO tarih / alan adı 0); D3'ün katalog üreticisi KOŞULMADI (§12). G hız: §10.

## 7. Mutant tablosu
Kopya /dev/shm/d4a1-mut (e12ebc8); her mutasyon uygulanıp ilgili testler TZ=UTC ve TZ=Europe/Istanbul koşuldu, dosya özgün hâline döndürüldü. SONUÇ 13 / 13 YAKALANDI (iki TZ) —
`docs/kanit/2026-12-02/d4a1-mutant-ozet.json`, `d4a1-mutant.log`.
| Mutasyon | Dosya | Başarısız test (UTC = İstanbul) | İlk kırmızı |
|---|---|---|---|
| M1 taban reddi kalksın | period.mjs | 5 | kilit KALDIRILSA da K ve öncesine … 409 devir-closed |
| M2 devir satırı düzenlenebilsin | devir/kurallar.mjs | 4 | stok açılış satırı düzeltilemez / silinemez (+ cari, kart, banka) |
| M3 çek devir olayı yanlış görünsün (ad kaybolsun) | lib/cheques.mjs | 1 | olay listesinde 'Devir' |
| M4 banka devir açılışı düzeltilebilsin | bank/accounts.mjs | 1 | devir açılışı Açılışı Düzelt ile değişmez |
| M5 Cari Bazında Tahsilat devir açılışını içersin | report-center.mjs | 1 | kart açılışı Cari Bazında Tahsilat'a girmez |
| M6 Cari Listesi dönem tahsilatı devir açılışını içersin | account-collections.mjs | 1 | Cari Listesi Tahsilat Dönemi |
| M7 Taksit Tahsilatları devir açılışını içersin | report-center.mjs | 2 | Taksit Tahsilatları (Ocak) + 03.10 kuralı |
| M8 Kasa raporu devir açılışını dönem girişi saysın | cash.mjs | 2 | Kasa Ocak özeti (uzman + evrak) |
| M9 yaşlandırma devir kalemini K+1 günüyle yaşlandırsın | receivable-aging.mjs | 1 | Vade Gecikme 16 gün |
| M10 göç 55 rowid'leri korumasın | migrations.mjs | 1 | olaylar rowid'leriyle (boşluk dahil) aynen |
| M11 fiş defteri tabanı denetlemesin | ledger-vouchers.mjs | 1 | K tarihli fiş 409 devir-closed |
| M12 stok hareketi düzeltmesinde koruma kalksın | routes/stock.mjs | 1 | stok açılış satırı düzeltilemez |
| M13 Silinenler'den geri almada taban etkisiz | period.mjs | 1 | Silinenler'den ≤K geri alma 409 |
Görev metnindeki listeden YAPILMAYANLAR (kural bu turda kodlanmadı): "KDV açılış dönemi kaybolsun" (G-3 yok), "stok değeri toplamdan dağıtılsın" (stok değeri D3 planından gelir — plan dosyaları yasak; D3'ün kendi mutasyonu var), "banka açılış tarihi K olsun" (açılış günü D4b / yardımcı yazar; ürün tarafı M4), "kilit izi yeniden hesaplanmasın" (iş 10 yapılmadı — ölçüm §12). Çek 'Geri Al' korumasının mutasyonu yok: devir olayı evrakın ilk olayı olduğundan bugünkü "geri alınacak işlem yok" kuralı da reddeder — ulaşılamaz koruma (bilerek savunma).

## 8. Komşular (E)
Liste `docs/kanit/2026-12-02/d4a1-komsu-liste.txt` (git grep taraması — değişen işlevlerin / uçların / göç sayısının adı geçen 380 test dosyası + şema kapısı, yedek, D2 / D3 devir testleri); parçalar ≤ 30 dk, her biri ayrı kanit kaydı.
| Parça | Kapsam | Sayılar | Çıkış |
|---|---|---|---|
| p1-UTC (commit a73f73f) | ilk 190 dosya | 1838 / 1840 | 1 — iki başarısız: `banka-210-goc` (fin_events kolon listesinde devir_run), `banka-210-post-statik` (CHECK listesi ile çek olay adları — 'devir') → ikisi de BEKLENTİ BİLEREK DEĞİŞTİ, cff5ded6'da düzeldi (31 / 31 yeniden koşu) |
| q02-UTC (cff5ded) | 3. çeyrek | 1011 / 1012 | 1 |
| q03-UTC | 4. çeyrek | 1038 / 1038 | 0 |
| q00-İstanbul | 1. çeyrek | 996 / 996 | 0 |
| q01-İstanbul | 2. çeyrek | 856 / 856 | 0 |
| q02-İstanbul | 3. çeyrek | 1011 / 1012 | 1 |
| q03-İstanbul | 4. çeyrek | 1038 / 1038 | 0 |
Tek kalan kırmızı (iki saat diliminde aynı): `test/mi2-grup-ozeti-251.test.mjs` '(d) dönem sınırı' — "no such column: e.devir_run": testin BELLEK İÇİ fikstür veri tabanında göç 56'nın sütunu yok (test fikstürü; ürün dosyası her zaman göçle tamamlanır). Ana oturumun kapsamı daraltan bildirimiyle bu turda DÜZELTİLMEDİ — fikstür D4b tur 1'de düzeltildi (yedek dalı `claude/ajan-252-d4b1`, commit 8fa9f588); birleşimde o düzeltmeyle birlikte alınmalı (aynı dosyaya bu turda dokunulmadı). Not: p1 yalnız UTC'de koşuldu; İstanbul'da p1 = q00 + q01 (yeşil).

## 9. BAŞ MİMAR KARARI GEREKİYOR
- G-3 (KDV açılışının dönem boyutu — B-4) ve G-4 (arşiv başvurusu) YENİ TABLO ister; şemadaki her tablo devir planının tablo sınıflamasında (`plan-reader.mjs` DEVIR_TABLE_CLASSES) olmak zorunda, yoksa ön denetim devri HER şirkette durdurur (`siniflandirilmamis-tablo`). `plan-reader.mjs` bu turda yasak. Seçenekler: A (ÖNERİ) TUR 2'de göç 58 / 59 + sınıflama satırları birlikte; B bu tura iki satırlık dar izin. Bu yüzden iş 6 (KDV açılışı) ve iş 11'in başvuru yazımı YAPILMADI.

## 10. Hız
ÖLÇÜLMEDİ (ana oturum ölçer). Eklenen okumalar: devir tabanı — yazım başına bir `settings` okuması + JSON ayrıştırma (dönem kilidi okumasıyla aynı düzen); devir satırı koruması — Düzelt / Sil isteği başına bir birincil anahtar okuması; raporlar — rapor başına TEK sorgu (kısmi dizinli `devir_run <> ''` kümesi); Kasa raporu — istek başına bir kısmi dizin sorgusu; yaşlandırma — sorguda bir CASE (satır başına okuma yok). Öğe başına ağır okuma eklenmedi (ders 47).

## 11. KULLANICIYA SORULMALI
- S-D4A1-1 (cari türü; kâhin okuması (3) ile bugünkü davranış AYRIŞIYOR — ölçüldü): ≤K'de YALNIZ cari hareketi (Borç Yaz / tahsilat) olan carinin türü yeni yılda (kilit K) değiştirilebiliyor (devirli 200; devirsiz 409 "kilitli dönemde hareketi var") — ≤K hareketleri arşivde, yeni yılda yalnız K+1 devir satırı var. ≤K kartı / evrakı olan caride devirli de 409 (aynı).
  A (ÖNERİ): devir satırı (devir_run) olan carinin türü de değişmez (409, DEVİR NEDEN DURDU iletisiyle) — kâhinin okuması ve kural kitabının "kilitli dönemde hareketi olan cari" kuralı devre aynen uygulanır; Ç: yeni yılın 120 / 320 açılışı arşivin türüyle tutarlı kalır. Yaygın programlar: devredilen carinin hesap türünü ayrı onaysız değiştirmez (doğrulanmadı — dayanak yazılmaz).
  B: bugünkü gibi (değişir); yeni yıl açılışı eski türün hesabında (120) kalır, sonraki hareketler 320'ye — mizan iki hesapta.
  C: Uç durum böyle kalsın (BİLİNEN SINIR).

## 12. DENENMEYEN / DOĞRULANMADI / YAPILMADI
- YAPILMADI (süre): iş 6 KDV açılışı (G-3 — §9), iş 8'in birim maliyet karşılaştırması ürün ürün yalnız miktar + değer (birim maliyet ayrı sınanmadı), iş 9 Ödeme Sözü (ölçüm: devir planında Ödeme Sözü alanı HİÇ yok — `plan.mjs` açık kalem satırında `expected` alanı yok → yeni yılda söz KAYBOLUR; türetilmiş kural "Ödeme Sözü taşınır" KABUL olduğundan soru değil → TUR 2'YE: plan satırına söz tarihi + D4b yazar), iş 10 kilit izi (ÖLÇÜLDÜ: yardımcının kurduğu dosyada, kilit K iken Mutabakat 'Donmuş Dönemin Kaynağı Değişti' + 'Kural Değişikliği Farkı (2 satır, 500)' YANLIŞ ALARMI veriyor — budamadan sonra izin / donmuş defterin yeniden hesaplanması D4b'nin işi; ölçüm betiği `test/devir-d4a1-kilit-izi-olcum.mjs`), iş 11 (Mahsup Et / iade bağı / Kapatılacak Fatura eski yıl belgesiyle) ÖLÇÜLMEDİ, iş 12 e-Belge KABUL / RED yanıtı ÖLÇÜLMEDİ, iş 13 S-T5-1 ekstre biçimi, iş 14 BM-T6-1 (Devir Raporu sayımı), iş 15 DÜŞÜK-1 (kalıcı test) YAPILMADI.
- D3 gerçek veri üreteci (t7 / t11 / t23 × iki TZ) üzerinde DEVİRLİ = DEVİRSİZ YAPILMADI.
- D3 ileti katalog üreticisi yeni iletilerle KOŞULMADI (iletiler `iletiDenetimi` ile testte denetlendi).
- Ekran görüntüsü / e2e ALINMADI (ekrana yeni denetim eklenmedi; yalnız olay listesinde "Devir" adı ve ret iletileri) — ders 57 kapsamı yok; ana oturumun ekran yürüyüşünde iletiler okunmalı.
- Cari silme (devir satırı olan carinin silinmesi), toplu silme, Excel ile toplu düzeltme yolları devir satırı korumasıyla SINANMADI (DOĞRULANMADI).
- Windows'ta koşulmadı (dosyaya dokunan yeni test yok; göç testi dosya kopyalar — CI'de görülmeli).

## 13. D4a TUR 2'YE
- Kilidi Aç'ın devir tabanının altına inmemesi (`routes/ledger.mjs`, kilit ucu) + Elle Fiş ön denetiminin (`routes/ledger.mjs:727` durumu) tabanı görmesi (fiş yazımı `ledger-vouchers.mjs`'te zaten 409).
- ≤K kaynaklı türetme kapalı: ≤K kayıtlı taksit kartının "Taksit Planı" satırı yeni yılda cari borcu üretmemeli (kart → net pay) — ölçülen fark 800 (§6 B (2)); kural `lib/accounts.mjs` accountLedger + tek borç sırası + defter rotası birlikte (önerilen yer: kartın `plans.devir_run` / `devir_open_minor` alanından okunur — göç 57 hazır); sınayan testin taslağı `test/devir-d4a1-modul.test.mjs` "cari bakiyeleri" adımındaki `known` haritası 0'a iner.
- Alacak Yaşlandırma "Faturasız" sınıfı (§6 B (1)) — devir açık kaleminin fatura kökeni (G-4 arşiv başvurusu) + TYK'nın kalem sınıfı.
- Ödeme Sözü'nün plan satırında taşınması (§12).
- G-3 / G-4 göçleri + sınıflama (§9); BM-T2-1 (arşiv başvurusunun tek borç sırasına tutunması), netleşme, açık kalem 519, KG-5, BM-6, BM-T4-1 (görev metnindeki liste, değişmedi).

## 14. D4b'YE (test yardımcısının yaptığı — ürünün yapması gereken)
- Kopyada ≤K budama (B tabloları, kapalı ≤K evrak), plan satırlarını sırayla yazma (vade → belge tarihi), her açılış satırına `devir_run`, stok ürün ürün açılış (is_opening), taksit kartı tek açılış + `plans.devir_run / devir_open_minor`, evrak 'devir' olayı — **olayın `created_at`'i evrakın K sonrası ilk olayından ÖNCE olmalı** (olay listesi `created_at, rowid` sırasıyla okunur; yardımcı K+1 gün başını yazar), Kasa açılışı (is_opening) + `devir_run`, K'de var olan HER banka hesabına `opening_date` = K+1 ve açılış (bakiye 0 olsa da — planda 0 bakiyeli hesabın satırı yok), `devir.years`, kilit K.
- Budamadan sonra kilit izi ve donmuş defter (pruneThrough + iz) yeniden hesaplanmalı — yapılmazsa Mutabakat yanlış alarm verir (ölçüldü, §12).
- Şüpheli kayıt açılışı (`doubtful_receivables.devir_*`), KDV açılışı (G-3), N-13 fişi, bağ yönlendirme (G-4) — yardımcı YAPMADI.

## 15. CI listesine eklenecek
Yeni dosyalar `test/*.test.mjs` deseniyle `npm test`'e kendiliğinden girer; ci.yml'ye ek gerekmez. Ölçüm betiği (`devir-d4a1-kilit-izi-olcum.mjs`) CI'ye girmez.

## 16. Kılavuz metni önerisi (son adayda)
"Yıl sonu devrinden sonra devredilen yılın (ör. 31.12.2026 ve öncesi) kayıtları arşivdedir; o tarihlere kayıt girilemez, düzeltilemez — dönem kilidi açılsa da. Düzeltme gerekirse Ayarlar › Yıl Sonu Devri › Devri Yenile. Devirden gelen açılış satırları (cari, kasa, stok, taksit kartı, çek / senet, banka) raporlarda ayrı 'Devir' satırında görünür, Ocak tahsilat / satış toplamlarına girmez; bu satırlar elle düzeltilmez."

## 17. Commit listesi ve dal ucu
700d7c59 tasarım · 7b85c722 göç 55–57 + devir tabanı · bf987dec devir satırı koruması + S-UZ-1 + uzman testi + Kasa / yaşlandırma · 1281e536 modül testi · e12ebc80 kart açılışı rapor testi ·
a73f73f4 Kanıt (iki TZ + eski kod) · 47a7d18a Kanıt (mutasyon 13/13 + kilit izi ölçümü) · 33578942 rapor taslağı · cff5ded6 iki komşu beklentisi + Kanıt p1-UTC · (bu commit) rapor son hâli.
Dal ucu: `claude/ajan-252-d4a1` (git ls-remote ile son hâl raporun son iletisinde).

## 18. Ana oturumun yeniden koşacağı komutlar
```
cd <ağaç> && TMPDIR=/dev/shm/<klasör> HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=<klasör> TZ=UTC node tools/kanit.mjs kos d4a1-yeni-UTC -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/devir-d4a1-goc.test.mjs test/devir-d4a1-taban.test.mjs test/devir-d4a1-uzman.test.mjs test/devir-d4a1-modul.test.mjs
(aynısı TZ=Europe/Istanbul)
Eski kod kırmızısı: git worktree add --detach <kopya> t252-d4a-taban; yalnız yeni test dosyaları + test/fixtures/devir-d4a-yeni-yil.mjs + test/fixtures/d4a1-v250/ kopyalanır.
Mutasyon: python3 -I <not defteri>/d4a1/mutant.py <çıktı klasörü> (kopya /dev/shm/d4a1-mut — betik yolları içinde).
Kilit izi ölçümü: node test/devir-d4a1-kilit-izi-olcum.mjs
```
