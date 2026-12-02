# D4b TUR 1 — kısa tasarım ve "Nasıl bozulur?" (2.5.2, devir yeri)

Görev metni: `docs/devir/2.5.2-DEVAM/d4b1-istem.txt`. Taban: `t252-d4b1-taban` (cff5ded6 — D4a tur 1 ucu). Bu tur: tasarım `D3-D4-TASARIM.md` §4.1'in 0–7. adımları, KURU KOŞU
(kopyada üret → doğrula; TAKAS YOK). Canlı şirket dosyası HİÇBİR koşulda değişmez (her testte sha256). Tek borç sırası / defter rotası / şüpheli defter türetmesi, devir saf hesabı
(`plan*.mjs`, `preflight.mjs`, `report.mjs`), D4a tur 1'in dosyaları ve takas yolları (`app.mjs`, `company-backups.mjs`, `companies.mjs`) YALNIZ OKUNUR. Göç YOK.

## 1. Modül / işlev sınırı

| Adım (§4.1) | Yer | İşlev | Not |
|---|---|---|---|
| 0 şirket açılır, ön denetim | `routes/devir.mjs` | `POST /api/admin/devir/uygula-dene` | `appFor(şirket)` (bekleyen göç) → ön izleme işi ŞART (`previewId`; aynı şirket / K / seçenek, bitmiş); ön izlemenin DURDURUR maddesi varsa BAŞLAMAZ (409, ön denetimin kendi iletileri); canlı veri damgası ≠ ön izlemeninki → BAŞLAMAZ (`onIzlemeBayatIletisi`) |
| 1 bakım kipi | `routes/devir.mjs` | `maintenance.run(şirket, { reason: "devir", runId })` | kip her durumda kapanır (run'ın finally'si) |
| 2 kalıcı devir yedeği | `routes/devir.mjs` → `backups.createDevirBackupFor` | etiket `devir-oncesi-<yıl>` | D2 / D4-ÖN yolu AYNEN (yeniden denemeli taşıma) |
| 3 boş alan + TEK kopya + iki çalışma dosyası | `apply.mjs` `checkFreeSpace`, `makeWorkCopies` (iş parçacığında) | statfs; gerek = 3 × (veri + -wal); `VACUUM INTO` salt okunur bağlantıdan → `devir-calisma/<runId>/arsiv.sqlite`; aynı dosyanın kopyası → `yeni-yil.sqlite` | ana iş parçacığı kopya yapmaz (§4.11) |
| 4 kopyada plan yeniden | `devir-worker.mjs` | `runPreview` (D3'ün AYNI işlevi) kopyanın salt okunur bağlantısında | damga ≠ ön izlemeninki → DURUR (uzman görüşü (2) → BAŞ MİMAR KARARI 27.11; §4.1'in "uyarır, sürer"i değişti); kopyadaki ön denetim DURDURUR → DURUR |
| 5 arşiv kopyası | `apply.mjs` `pruneArchive`, `prepareArchive` | >K budama (§2 sınıfı), kapanış fişleri `vouchers.postAll(…, { lockThrough: K })` (kilit + freezeSync aynı işlemde), `devir.archive`, oturum / mobil boşaltılır, `meta.instanceId` yeni, WhatsApp içerik / telefon / PDF anonim ize (B-1), günlük kipi DELETE | kilit zaten ≥ K ise önce kopyada kilit K−1'e çekilir (C2 §11: "önce ayrı işlemde kilit geri alınmalı"); yalnız (K−1, K] yeniden donar |
| 6 yeni yıl kopyası | `apply.mjs` `pruneNewYear`, `writeOpenings`; `ledger-vouchers.mjs` `pruneVouchersThrough`; `ledger-snapshots.mjs` `pruneThrough` | ≤K budama + planın yazım kümesi TEK işlemde (`store.raw("devir.apply")` + kasa / banka açılışı `bank.post`) | ayrıntı §3 |
| 7 değişmezler | `apply.mjs` `measureInvariants` (iş parçacığında, iki kopyanın kendi bağlantısı) | §4 | biri (kabul sınıfı) tutmazsa kopyalar silinir, canlı aynen, DEVİR NEDEN DURDU |
| (yarıda kalan) | `routes/devir.mjs` kayıt anında `cleanStaleWork` | açılışta `devir-calisma/` altındaki her klasör (yalnız kendi tam yolu) silinir | `app.mjs` yasak → uçların kaydı açılışta bir kez |

İş parçacığı (`devir-worker.mjs`): `{ livePath, workDir, job, time, previewStamp, test }` alır; aşama iletileri `{ type: "progress", asama }`; sonuç `{ ok, result }` ya da
`{ ok: false, neden: { kod, ayrinti } }` (kod → `iletiler.mjs devirUygulamaIletisi`). Kopyalar iş parçacığının kendi yazılabilir bağlantılarında; iş parçacığı her yolda
bağlantılarını kapatır; çalışma klasörünü ANA iş parçacığı iş parçacığı bittikten SONRA siler (`rmSync` yeniden denemeli — Windows'ta açık tutamak yok, ders 48).

Kuru koşunun sonucu: iş kaydı (bellekte) `{ state: done | stopped | failed, asama, sonuc { calisma, dosyalar { arsiv, yeniYil } (yol + sha256 + boy), canli { sha256Once, sha256Sonra }, tablolar[], degismezler[], bekleyen[], yazim{}, sureler{} }, nedenler[] }`.
Başarıda iki çalışma dosyası takas için KALIR (TUR 2 kullanır); bir sonraki deneme ya da açılış eskisini siler.

## 2. Tablo sınıfları (§2) — uygulayıcının kuralı (`apply.mjs` `APPLY_RULES`; her tablo hem `DEVIR_TABLE_CLASSES`'ta hem burada — yoksa test KIRMIZI)

| Tablo | Arşivde | Yeni yılda |
|---|---|---|
| O: users, roles | aynen | aynen |
| O: sessions, mobile_* | boşaltılır | aynen |
| D (settings, kayıt / görev / sohbet / tablo / maliyet / e-Belge izi / banka tanımları …) | aynen (settings'e `devir.archive`, kilit K) | aynen (settings'e `devir.years`, kilit, `invoice.numberFloor`) |
| D: wa_jobs, wa_job_pdfs, message_sends | içerik / telefon / PDF anonim ize (B-1) | aynen |
| D: bank_accounts | aynen | `opening_date` = K+1 (K'de var olan hesap) |
| D: invoice_repeats | aynen | aynen (şablon taslağı — TUR 2, aşağıda) |
| B: payments, cash_entries, account_entries, stock_moves, plan_entries, plan_imports, fin_events (+ bank_lines), vat_offsets, invoice_offsets, invoices (+ invoice_lines) | >K budanır | ≤K budanır + açılış |
| B: ledger_vouchers (+ satırlar) | >K budanır (dar yol) + kapanış fişleri | ≤K budanır (`pruneVouchersThrough`: tetikleyici kaldırma deseni, rowid sırası korunur, izler kalır) + N-13 |
| B: ledger_snapshot_runs, ledger_snapshots, ledger_valuation_cards | (kilit < K) freezeSync (kilit, K]; (kilit ≥ K) önce K−1'e geri çekme | `pruneThrough`: bütün donmuş satır / koşu / kart kalkar, kapsamı K olan tek koşu (izi budamadan SONRA hesaplanır); canlı kilit > K ise (K, kilit] yeni yılın verisiyle yeniden donar |
| A: cheques, cheque_events, cheque_collections | issue_date > K evrak (+ olay, tahsile verme) budanır; ≤K evrakın >K olayları budanır | K'de açık evrak kalır (≤K olayları → tek `devir` olayı, K+1); açık olmayan ≤K evrak + olayları + tahsile vermeleri budanır |
| A: doubtful_receivables, doubtful_provisions | date > K budanır | planın açık kaydı kalır (`devir_run`, `devir_open_minor`, `devir_provision_minor`); öbür ≤K kayıt + karşılıkları budanır |
| A: plans, plan_items | registered_on > K kart (+ taksit, tahsilat) budanır | KART KALIR (planın kartları; `devir_run`, `devir_open_minor`); plana girmeyen ≤K kart (silinmiş) aynen |
| A: pos_sales, pos_items | date > K satış (+ kalemleri) budanır | bekleyen kalemi olmayan ≤K satış + kalemleri budanır |
| A: bank_plans, bank_jobs | aynen | tamamlanmış ≤K plan / biten ≤K iş budanır |
| A: trash | aynen | aynen — BİLİNEN SINIR: ≤K para kalemi kalır; Silinenler'den ≤K geri alma D4a tabanıyla 409 (D4a tur 1) |

## 3. Yeni yıl yazım kümesi (planın `newYear`'ı; sıra ve kimlik)
Tek dış işlem (`store.tx`), içinde `store.raw("devir.apply")`. Kimlikler planın `kimlik`'i (belirlenimli; Devri Yenile bulur), her satırda `devir_run` = çalışma kimliği.
1. Cari (`cariler[].satirlar`): planın sırasıyla (net / toplam satırları → açık kalemler vade sırasıyla); `is_opening` = planın `acilis`'i; `due_date` = `vade`; `expected_date` =
   `beklenenTarih` (Ödeme Sözü — D4a TUR 2'nin plan alanı gelince dolar); `source` '' (para satırı değil: kind debt / credit).
2. Kasa: `bank.post` içinde `cash_entries` (is_opening = 1, `bank.eventFor`) — tek kaynak para satırı; eksi kasada `out`.
3. Banka: K'de var olan her hesaba `opening_date` = K+1; tutar ≠ 0 ise `bank.voucher("opening")` (programın açılış satırları `openingLines`), olay `devir_run`.
4. Stok: ürün başına `stock_moves` (is_opening = 1, miktar eksi dahil; birim = planın birim maliyeti; değer planın).
5. Taksit kartı: `plan_entries` (opening = 1, tutar = K'ye kadar ödenen, sıfırsa yazılmaz) + `plans.devir_run` / `devir_open_minor` (= kalan).
6. Evrak: tek `devir` olayı (`from_status` '', `to_status` = K'deki durum, `created_at` = K+1 gün başı — K sonrası olaylardan ÖNCE sıralanır; D4a raporu §14).
7. Şüpheli: `doubtful_receivables.devir_*` (planın kalan / karşılık).
8. N-13: `vouchers.post({ type: "opening" … })` (iç API; izi kalır).
9. Bağlar (`baglar`): açık kaleme yönelen bağ → devir kalemi; arşiv başvurusu → alan '' (G-4 tablosu YOK — TUR 2; kayıt sonuçta listelenir).
10. Ayarlar: `ledger.lockedUntil` = max(K, canlı kilit), `devir.years` += { year, cutoff: K, runId, at }, `invoice.numberFloor` (seri, K yılı) tabanı.
11. `pruneThrough` en SON (kilit izi açılışlardan sonra).
YAZILAMAYANLAR (TUR 2 / göç gerekli): KDV açılışı (`vergi` — G-3 / göç 58), öbür alt defter (`digerAltDefter`), şablon taslakları (`sablonlar`), mahsup ayırımları
(`mahsupAyirmalari` — tek borç sırası). Sayıları sonuçta "yazılmadı" diye listelenir; değişmezde vergi hesapları "bekleyen" sınıfında.

## 4. Değişmezler (§4.1 7) ve sınıfı
Kabul (tutmazsa DURUR): A1 arşivde >K tarihli satır / madde yok; A2 arşiv kapanıştan sonra 6 / 7 sınıfı = 0; A3 arşiv 590 / 591 = planın dönem sonucu; A4 arşiv kilit = K ve kapsam = K;
A5 arşiv hesap bakiyeleri (1–5, alt hesap, cari) = planın kapanış bakiyeleri; Y1 yeni yılda ≤K satır yok (B tabloları); Y2 tablo sayıları (arşiv ≤K + yeni yıl >K = canlı; D tabloları
eşit); Y3 stok ürün ürün (açılış miktarı ve değeri = plan); Y4 kilit / taban / kapsam; Y5 hesap bazında DEVİRLİ = DEVİRSİZ (yeni yıl − canlı (>K) = arşiv K) — tek borç sırasına
BAĞLI OLMAYAN hesaplarda (100, 101–103, 108, 121, 153, 300, 309, 321, 5xx (519 hariç) …); M1 arşivde tam Mutabakat yeşil.
Ölçülür, kabul DEĞİL (D4a TUR 2 / G-3 bekleniyor — "bekleyen"): Y5'in cari boyutlu hesapları (120, 320, 336, …), 127 / 128 / 129, 519, KDV (190, 191, 193, 360, 391), 6 / 7 sınıfı;
Y6 yeni yılda ≤K tarihli Ana Defter maddesi yok (≤K bastırma); M2 yeni yılda tam Mutabakat. Sonuçta ayrı tabloda; kırmızısının nedeni raporda okunur.

## 5. Kesme noktaları (§4.2 1–7; YALNIZ TEST `__devirUygulamaTest`)
`kip` (bakım açıldı) · `yedek` (devir yedeği alındı) · `alan` (boş alan denetlendi) · `kopya` (iki çalışma dosyası) · `plan` (kopyada plan) · `arsiv` (arşiv kopyası bitti) ·
`yeni-yil` (yeni yıl kopyası bitti) · `degismez` (değişmezler bitti, sonuçtan önce). Kesinti = iş parçacığı o noktada ölür (`process.exit` — temizlik çalışmaz) → ana iş parçacığı kopyaları siler,
canlı aynen, kip kapanır. Süreç ölümü (sunucu kapanır) → bir sonraki açılışta `devir-calisma/` silinir. Disk dolu: boş alan (statfs yerine test değeri) ve VACUUM INTO / budama
sırasında `SQLITE_FULL` (zorla) → `disk-dolu` nedeni.

## 6. Nasıl bozulur? (testler buradan)
1. Ön izlemesiz ya da başka şirketin / K'nin / seçeneğin ön izlemesiyle başlatma. 2. Ön izlemeden sonra kayıt girilir (damga) — DURUR, canlı aynen. 3. Ön denetim DURDURUR
(ör. Gönderilecekler'de belge) — BAŞLAMAZ, yedek de alınmaz. 4. Aynı anda ikinci devir isteği (aynı ya da öbür şirket) — 409. 5. Bakımdaki şirket — 409. 6. Her kesme noktasında
kesinti — canlı sha256 aynı, klasör silindi, kip kapalı. 7. Disk dolu (alan denetimi, kopya, budama). 8. Önceki kesintiden kalan çalışma klasörü — açılışta silinir.
9. ≤K / K / K+1 sınırı: K günü tarihli satır arşivde, K+1 yeni yılda (aynı gün birden çok satır, ders 31 — rowid sırası korunur). 10. Kilit önceden K'de / K'den sonra / yok.
11. Ters kaydı K'den sonra yazılmış ≤K fişi (yeni yılda "ters kaydın asıl fişi yok") — ölçülür, BAŞ MİMAR KARARI. 12. 001 (ortak katman aynı dosyada) — arşivde oturum / mobil boş,
kullanıcılar aynen; 002 — aynı yol. 13. Her tablonun sınıfı; sınıfsız yeni tablo → test KIRMIZI. 14. e-Belge: devir sırasında sahte EDM'ye istek 0, kullanım sayısı aynı.
15. Değişmez tutmadı (zorla: kopyada bir satır değiştirilir) — kopyalar silinir, DEVİR NEDEN DURDU. 16. Yazım kümesinin her türü (cari, kasa, banka, stok, kart, evrak, şüpheli, N-13,
bağ, ayar) en az bir senaryoda.

## 7. Tek borç sırasına bağlı değişmezler (4. madde)
Cari bakiye / açık kalem / gecikmiş, cari boyutlu hesap bakiyeleri, 519, ≤K madde bastırma (kart, şüpheli, KG-5), Mutabakat'ın tek borç sırası / defter rotası bölümü — D4a TUR 2'nin
kuralları (netleşme, kart → net pay, açık kalem 519, ≤K bastırma) gelmeden YANLIŞ çıkması beklenir. Bu turda ölçülür, sonuçta `bekleyen` tablosunda; GEÇİŞTİRİLMEZ (bayrak / istisna yok —
sınıflama hesap kodundan, sabit listeyle).
