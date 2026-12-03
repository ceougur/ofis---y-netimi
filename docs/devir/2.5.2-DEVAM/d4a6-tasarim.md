# D4a TUR 6 — yeniden üretim, göç tasarımı, nasıl bozulur (koddan ÖNCE)

Taban: `t252-d4a6-taban` = 85ca5a7b9 (D4a TUR 5 ucu). Yedek dalı `claude/ajan-252-d4a6`. Görev metni `docs/devir/2.5.2-DEVAM/d4a6-istem.txt`.

## (a) 100 bin sınıf tablosu — TABANDA yeniden çıkarıldı (UTC, takaslı kip)

Yöntem TUR 5 §2'nin yöntemi (betik not defterinde `d4a6/betik/sinif.sh` + `olc-sinif.mjs`; veri ana oturumun `ana-kabul/temiz-100k` kopyası, kendi klasörümde `/dev/shm/d4a6-veri/`;
kod `/dev/shm/d4a6-eski/eski` = t252-d4a6-taban). Ham çıktı: kanıt commit'inde `docs/kanit/2026-12-03/d4a6-sinif-taban-UTC.*`.

| Değişmez / sınıf | TUR 5 §2 'Bu tur' | Taban (bu tur yeniden) | Aynı mı |
|---|---|---|---|
| ön izleme | done, DURDURUR yok | done 23.938 ms, DURDURUR [] | aynı |
| devirli-devirsiz-bekleyen 336 / 336.90 | +38.675.590,36 | beklenen −3.867.559.036 kuruş, bulunan 0 → fark +38.675.590,36 | aynı |
| devirli-devirsiz-bekleyen 519 | −38.675.590,36 | beklenen −3.831.547.116, bulunan −7.699.106.152 → fark −38.675.590,36 | aynı |
| mutabakat-yeni-yil stock:opening | 903 | 903 (ör. `stock-open:devir-2026-stok-…: defter 153 679934.81 / 519 679934.81 · hareket 679934.83`) | aynı |
| mutabakat-yeni-yil opening:519 | −7,97 | fark −7,97 (defter −76.991.061,52, beklenen −76.991.053,55) | aynı |
| kuru koşu | kırmızı | done 67.291 ms; kırmızı: devirli-devirsiz-bekleyen, mutabakat-yeni-yil | aynı |
| takas | "Devir Denetimi Tutmadı" | stopped 66.861 ms, "Devir Denetimi Tutmadı" | aynı |

Yük ölçüm sırasında 8–10 / 4 çekirdek (başka ajanlar) — sınıf tablosu sayı ölçümüdür, süre kanıtı DEĞİL.

## (b) Göç tasarımı (numaralar 60–64; ana oturum dağıttı)

| No | Tablo / sütun | Varsayılan / eski veri | Devrin tablo sınıflaması (plan-reader / APPLY_RULES / budama) | Okuyucular (`git grep`) |
|---|---|---|---|---|
| 60 | YENİ tablo `payment_openings` (id, account, sub, minor, date, devir_run, created_at) + `date` dizini | boş tablo; eski veriye satır yazılmaz (yalnız devir yazar) — TUR 5 ucu ve v2.5.1 verisinde boş | sınıf B (`date`); arşiv `budanir` (date > K), yeni yıl `budanir` (date ≤ K — devrin yazdığı K+1 satırı kalır); Devri Geri Al: devir_run'lı satır (D4c TUR 2'ye) | `server/routes/ledger.mjs` rows() (açılış fişi B/A 336.90 ↔ 519) ve expected() (336 alt defter beklenen); `server/lib/ledger-opening.mjs` openingCounterpart (`parts.payments`); `server/lib/devir/apply.mjs` (yazım, budama); `devir-worker.mjs` (writtenRows) |
| 61 | YENİ tablo `stock_price_history` (item_id, old_price, new_price, changed_at) + `stock_items` üzerinde AFTER UPDATE OF unit_price tetikleyicisi (changed_at = NEW.updated_at — uygulamanın saati; sahte saatle uyumlu) | boş; göçten ÖNCEKİ fiyat değişiklikleri bilinmez (BİLİNEN SINIR: o ürünlerde bugünkü davranış — kart fiyatı) | sınıf B (`date` = substr(changed_at,1,10)); arşivde kalır (aynen), yeni yılda aynen (geçmiş fiyat bilgisi) | `server/lib/devir/plan-reader.mjs` (K'deki kart fiyatı: K'den sonraki İLK değişikliğin eski fiyatı); `apply.mjs` arşiv kopyasında kart fiyatı K fiyatına (arşivin dondurulan kartları K günü) |
| 62 | `account_entries.devir_role` TEXT NOT NULL DEFAULT '' (BM-6) | '' (eski bütün satırlar); yalnız devrin açık kalem satırı 'odeme' alır | sütun — tablonun sınıfı değişmez (A: account_entries) | `server/lib/devir/apply.mjs` (yazım: plan `rol === 'odeme'`); `server/lib/obligation-input.mjs` withExtras (kuyruk girdisinde ödeme satırı) — ledger / rapor okuyucuları sütunu OKUMAZ (satır türü debt / credit kalır → Tahsilat / Ödeme raporları, kasa / banka okuyucuları devir satırını hiç saymaz) |
| 63 | YENİ tablo `vat_invoice_openings` (id, invoice_id, invoice_no, invoice_date, party, kind, date (KDV günü), rate, net, vat, withheld, try_vat, try_withheld, devir_run, created_at) | boş; yalnız devir yazar | sınıf B (`date` = KDV günü > K); arşiv `budanir` (date > K — arşivde fatura AYNEN durur), yeni yıl `budanir` (date ≤ K: hiç yoktur) | `server/routes/report-center.mjs` KDV Özeti (yalnız tablo dolu ise birleşik sorgu; boşsa eski sorgu AYNEN — devirsiz sha); `server/lib/devir/apply.mjs` (yeni yıl budamasından önce fatura satırlarından yazım) |
| 64 | KULLANILMADI | — | — | — |

NOT (rapor yazılırken düzeltildi): göç numaraları kodlama sırasıyla verildi — 60 `payment_openings`, 61 `stock_price_history`, 62 `account_entries.devir_role`, 63 `vat_invoice_openings` (server/lib/migrations.mjs); tasarımın ilk hâlinde 61–63 başka sıradaydı.

Stok değeri (S-D4A4-1 = A) GÖÇ İSTEMEZ: devrin açılış satırı zaten `amount` = planın değeri (kuruş) yazıyor; okuyucular (Ana Defter `stockOpeningValue`, stok değerlemesi, Stok Hareketleri raporu, Mutabakat stock:opening, 519 beklenen) devir izli (`devir_run` dolu) açılış satırında `amount`'u, öbür açılışlarda bugünkü miktar × birim fiyat kuralını AYNEN okur (devirsiz dosyada devir izli satır yok → sayı değişmez).

## (c) Yeniden üretim ve kök neden (küçük senaryo)

1. **336.90 (İş 1)** — test `test/devir-d4a6-kayit-tahsilati.test.mjs`: KT-1 10.11 1.000; KT-2 15.12 500; KT-1 03.01 200 (Kasa). Tabanda kuru koşu `devirli-devirsiz-bekleyen` 336|336.90 beklenen −170.000 / bulunan −20.000 kuruş, 519 beklenen 0 / bulunan −150.000; takas 'stopped'. KÖK NEDEN: plan (`lib/devir/plan.mjs` other — 'kayit-tahsilati' satırı) bakiyeyi biliyor; uygulayıcı (`apply.mjs` writeOpenings) 'diger-alt-defter' satırlarını yalnız `skipped` listesine yazıyordu — kayıt tahsilatı alt defterinin ≤K satırları (`payments`) budanınca 336.90'ın kaynağı yok.
2. **Stok değeri (İş 2)** — kök neden: uygulayıcı `unit = değer / miktar` (tam ondalık) yazıyor; okuyucular birim fiyatı 4 haneye yuvarlayıp (Mutabakat `integrity.mjs` stock:opening, `ledger-opening.mjs`) ya da miktar × birim fiyatı kuruşa yuvarlayıp (`general-ledger.mjs` stockOpeningValue) değeri YENİDEN türetiyor → 903 üründe ±0,01–0,02; 519 toplamında −7,97. S-D4B1-1: faturasız girişli ürünün K değeri `stock-valuation.mjs` cardAt'te K'den sonra değişmiş kart fiyatını okuyor (fiyat geçmişi yok; dondurulmuş kart yalnız Dönem Kilidi'nde).
3. **BM-6 (İş 3)** — kök neden: `plan.mjs` açık kalemin `rol` alanını (yukumluluk / odeme) üretiyor, `apply.mjs` satırı yalnız debt / credit yazıyor; kuyruk (`obligation-queue.mjs` withDevir) satırdan ödemeyi ayırt edemez → ödeme rolündeki açık kalem (tedarikçiye avans) devirli dosyada yükümlülük gibi sıraya girer.
4. **KDV Özeti detayı (İş 3)** — kök neden: KDV Özeti (`report-center.mjs` kdv-ozeti) satırlarını `invoices` / `invoice_lines`'tan KDV gününe göre kuruyor; K'den önce tarihli, KDV İndirim Dönemi K'den sonraki alış faturası yeni yılda budanıyor (`pruneNewYear` issue_date ≤ K) → Ocak dönemi detayında yok (hesap tutarı vat_openings ile var, belge satırı yok).
5. **İki ileti (İş 4)** — `lib/devir/iletiler.mjs`: 'Hesabı Atanmamış Banka Bakiyesi Var' metni S-D4B2-1 = A'dan önce yazılmış (102.00 / 108.00 artık açılışla taşınıyor); 'Devir Denetimi Tutmadı' NE OLDU değişmez adlarını sayıyor, hesap / tutar yok; 'Mutabakat Testi'ni çalıştırın' adımı canlı dosyada kırmızı olmasa da çıkıyor (yukarıdaki taban çıktısı).
6. **Kanca (İş 6)** — `routes/devir.mjs` `__devirUygulamaTest.olcumSartAtla` takas şartını (ölçüm) testte atlatıyor; test yardımcısı (`test/fixtures/devir-d4a-yeni-yil.mjs` devirliKur) yapay kimlik kalıbı kullanıyor.

## (d) S-SUR7-1 ETKİ LİSTESİ (devirsiz dosyada; Excel / Sheets'ten yüklenen kartın 'Excel'de ödenmiş' satırı — `plan_entries.opening = 1`, tarihi bugün YÜKLEME GÜNÜ; A: Kayıt Tarihi)

Örnek: Kayıt Tarihi 15.11.2026, kart 1.000,00, Ödenen 100,00, yükleme 05.01.2027.

| Okuyucu (dosya) | Ekran / rapor | Tarihi okuyor mu | A ile değişen (örnek) |
|---|---|---|---|
| `lib/account-lines.mjs` → `lib/accounts.mjs` accountLedger | Cari Ekstre, carinin tarihli bakiyesi, Cari Mizanı | evet (satır tarihi) | 31.12'de bakiye 1.000 → 900 (A); 05.01'den sonra aynı |
| aynı satırlar → tek borç sırası (`obligation-input` / `obligation-queue`) | Vade Takip, Geciken Taksit, Ödeme Hatırlatma | evet (olay sırası) | ödenmiş kısmın kuyruk günü 05.01 → 15.11 |
| `routes/report-center.mjs` Cari Bazında Tahsilat (accountLedger satırları; 'Önceden Ödenen (Açılış)' sütunu) | **Tahsilat raporu** | evet (dönem süzgeci) | Kasım–Aralık dönemi: Önceden Ödenen 0 → 100,00; Ocak dönemi: 100,00 → 0 — **DÖNEM TOPLAMI DEĞİŞİR** |
| `routes/report-center.mjs` Taksit Tahsilatları (`plan_entries` e.date süzgeci; özet 'Önceden Ödenen (Açılış)', 'Toplam Tahsil Edilen') | **Tahsilat raporu** | evet | aynı kayma — **DÖNEM TOPLAMI DEĞİŞİR** |
| `lib/account-collections.mjs` (Cari Listesi 'Tahsilat' sütunu — S-BKT2-1 = A; grup bazında tahsilat raporu — S-GRT-1 = A) | **Tahsilat** sütunu / raporu | evet | aynı kayma — **DÖNEM TOPLAMI DEĞİŞİR** |
| `lib/insight/case-collections.mjs` | kayıt tahsilat göstergesi | açılışı DIŞLIYOR | değişmez |
| Ana Defter (`general-ledger.mjs`) | Yevmiye / Mizan | Kayıt Tarihi'ni zaten kullanıyor (S-KD-3 = B) | değişmez |

SONUÇ: üç Tahsilat raporu / sütunu açılış satırının TARİHİNİ okuyor ve dönem toplamı değişir → görev metnindeki DİKKAT gereği o raporlar için KODLANMAZ → raporda 'KULLANICIYA SORULMALI'. Cari defterin (ekstre, tarihli bakiye, Cari Mizanı, kuyruk) tek başına değiştirilmesi aynı satırı iki tarihle okutmayı ister (account-lines satırı hem Cari Bazında Tahsilat'a hem ekstreye gider) — tasarımı soru yanıtıyla birlikte yapılır (İş 9 bu turda yalnız etki listesi + soru; kod sonraki devir turuna — gerekçe raporda).

## (e) Nasıl bozulur

| Durum | Bu turun karşılığı |
|---|---|
| Sıra değiştir: kayıt tahsilatı önce / cari önce / stok önce; Ocak hareketi devirden önce girilmiş | İş 1 testi Ocak tahsilatı devirden ÖNCE girilmiş; 100 bin verisi karışık |
| Ad / kod değiştir: kayıt anahtarı, ürün kodu, kart fiyatı K'den sonra | S-D4B1-1 testi: kart fiyatı K'den sonra iki kez değişir; ürün adı değişir |
| Sil + aynı adla yeniden aç (ürün, cari) | stok testi silinmiş ürün (açılışsız) — TUR 5 kuralı aynen |
| Eski sürümden gelen veri (v2.5.1) | İş 5 zinciri: v2.5.1 gerçek koduyla veri → göç 55–63 → devir |
| Yarıda kesilen göç | her göç `CREATE … IF NOT EXISTS` / sütun varsa atla; göç testi iki kez koşar |
| Yedekten geri yükleme | şema kapısı (sema-kapisi-bs7) + geri yükleme testleri komşu (ders 10) |
| Devri Geri Al → yeniden devir | yeni tabloların satırları devir_run izli (Geri Al / Yenile mantığı D4c TUR 2 — rapora) |
| Devirli ↔ devirsiz | her testte iki dosya; devirsiz eşdeğerlik 100 bin, yanıt sha'sı |
| İki şirket | göçler şirket dosyası başına (ortak katman) — şirket testleri komşu |
| Gece yarısı İstanbul ↔ UTC | bütün yeni testler iki TZ; tetikleyicinin günü `updated_at`'ın yerel günü (localDayOf) |
