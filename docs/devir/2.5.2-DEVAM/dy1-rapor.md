# DY1 — D4a TUR 6 + 7 + 8 DOĞRULAMA KOŞULARI — RAPOR (TASLAK, adım adım yazılıyor)

Sınama ağacı `/dev/shm/dy1-sin` (dal `dy1-sinama`): `844cd66eb` + `git merge --no-ff t252-d4a8-uc` (634d859e5) → ağaç `eb3c2c7cc7b5840c7b60556d0e92ac34601c7698` (görev metninin beklediğiyle AYNI). Birleşim commit'i f03e2e3fb (ürün kodu değişmez).
Yedek dalı `claude/ajan-252-dy1`. Ham kanıt `docs/kanit/2026-12-04/dy1-d4a678/`.

## SÜREN KOŞU (06:31 UTC; ana oturumun hız ölçümü — özel kilit — bitene kadar hepsi yuk-kilit'te bekliyor)
- tam npm test p1 BİTTİ (1863 / 1863); p2 → p3 → p4 sırayla (`seritB.sh`; kayıt `dy1-tam-p<n>`), sonra kaynak tarayıcılar (`dy1-kaynak-tarayici-<TZ>`) ve `sema-kapisi-bs7` e2e (`dy1-sema-kapisi-bs7-<TZ>`).
- kâhin cari UTC BİTTİ; kâhin cari İstanbul → sürücü UTC → sürücü İstanbul (`kahin-zincir.sh`; `dy1-kahin-cari-Istanbul`, `dy1-surucu-<TZ>`), sonra komşular İstanbul iki parça (`seritA.sh`; `dy1-komsu-Istanbul-p00/p01`).
- mutasyon TUR 8 İstanbul (`dy1-mut8-Istanbul`).

## İŞ 1 — ESKİ KOD KIRMIZILARI (her turun KENDİ tabanı; seyrek ayrı kopya; yeni testler `t252-d4a8-uc`'den — içerikleri tur uçlarıyla bayt bayt aynı, `git diff --stat` boş)

Kopyalar: `/dev/shm/dy1-e6` (t252-d4a6-taban 85ca5a7b9), `/dev/shm/dy1-e7` (t252-d4a7-taban d30be786e), `/dev/shm/dy1-e8` (t252-d4a8-taban 5eb8ca81b). Komut: `bash kos.sh <kopya> <TZ> <ad> 1200 -- node --test --test-concurrency=1 <testler>`
(yuk-kilit + `kanit.mjs kos`; betik `docs/kanit/2026-12-04/dy1-d4a678/betik/`). Kayıtlar `dy1-d4a678/eski/dy1-<ad>-<TZ>.json/.log`; dosya başına kırmızı + ilk hata satırı `eski/ozet-<ad>-<TZ>.txt`.
Kırmızı nedenleri iki TZ'de AYNI (sayılar ayıklanınca kırmızı listesi md5 eşit).

| Tur · test | Raporda söylenen (bölüm) | Benim koşum UTC · İstanbul | Kırmızının iletisi (okundu) | Sonuç |
|---|---|---|---|---|
| 6 · `devir-d4a6-kayit-tahsilati` | 1 / 7; kuru koşuda 336.90 / 519 değişmezi, takas "Devir Denetimi Tutmadı" (§4) | 1 / 7 · 1 / 7 | kuru koşu: 336\|336.90 beklenen −170000 bulunan −20000, 519 beklenen 0 bulunan −150000; takas `degismez` "Devir Denetimi Tutmadı"; sonraki 4 adım "Cannot read properties of undefined" (devirli dosya yok — zincirleme) | AYNI |
| 6 · `devir-d4a6-stok-degeri` | 1 / 8; "no such table: stock_price_history"; kuru koşuda stock:opening; takas durur (§4) | 1 / 8 · 1 / 8 | `no such table: stock_price_history`; kuru koşu `stock:opening` (Açılış Stoku ↔ Ana Defter) kırmızı; takas "Mutabakat Testi (Yeni Yıl)"; kalan 4 zincirleme | AYNI |
| 6 · `devir-d4a6-kdv-ozeti` + `devir-d4a6-odeme-rolu` | 6 / 13 (§4) | 6 / 13 · 6 / 13 (kdv 0 / 5 kırmızı 5; ödeme 2 kırmızı) | `no such table: vat_invoice_openings`; KDV Özeti Ocak / Şubat / Yıl / ay ortası satırlar devirli ≠ devirsiz; `no such column: devir_role`; T1 faturası devirli ≠ devirsiz | AYNI |
| 6 · `devir-d4a6-iletiler` | 0 / 4 (alt testlerle 7 kırmızı) — TUR 6 tabanı M25 testinden ÖNCEydi (§4) | 0 / 5 · 0 / 5 (dosyanın bugünkü hâli 5 yaprak, hepsi kırmızı; M25 kuru koşu testi dahil) | eski ileti "hesabı atanmamış banka / POS bakiyesi … Hesabı Atanmamış Eski Hareketler"; "tanımı programda bulunamıyor" yok; "100 Kasa: beklenen … bulunan" farkı yazılmıyor (kuru koşu testi de aynı nedenle) | AYNI (sayı farkı yalnız M25 testinin sonradan eklenmesi — raporun kendi notu) |
| 6 · `devir-d4a6-v251-zincir` | "göç 60–63 yok — şema 63'e ulaşamaz" (§4, §13) | 0 / 3 · 0 / 3 | `59 !== 63` (şema sürümü); takas "Devir Denetimi Tutmadı"; "takaslı devir bitmedi" | AYNI |
| 6 · `devir-d4a6-tablodan-aktar` | kırmızı iddiası YOK (M22 koruma testi) | 2 / 2 · 2 / 2 | — | AYNI (koruma) |
| 6 · `devir-d4a5-evrak` (beklenti BİLEREK) | 7 / 8; etiket "· 01.01.2027", beklenen "· 15.12.2026" (§4) | 7 / 8 · 7 / 8 | `statusLabel 'Bankada Tahsilde · Ziraat Bankası · 01.01.2027'` ≠ `… 15.12.2026` (givenDate 2027-01-01 ≠ 2026-12-15 / 16) | AYNI |
| 6 · `devir-d4a1-uzman` (yeni yardımcıyla) | 16 / 17; 0 bakiyeli banka hesabına açılış 200 (409 beklenen) (§4) | 16 / 17 · 16 / 17 | `200 !== 409` | AYNI |
| 6 · `devir-d4b2-ileti` (beklenti BİLEREK) | atanmamış iletisi eski metni (§3 / §4) | 1 kırmızı · 1 kırmızı | regex `tanımı bulunamayan bir banka alt hesabında bakiye var: 102.00 …` eşleşmedi (eski metin) | AYNI |
| 7 · `devir-d4a7-bekleyen-sinifi` | 1 / 9 (yalnız devirsiz DİŞ); kanca testi 'stopped' beklenirken 'done' (§6) | kancasız 1 / 9 · 1 / 9; yalnız `boz:"bag"` kancası uygulanmış (ders 51; ikinci hunk — kabul süzgeci — UYGULANMADI) 1 / 9 · 1 / 9 | kuru koşu değişmez listesi farkı (mutabakat-yeni-yil "evrak bağı"); 'bekleyen' (kabul false) üç değişmez; takas "Mutabakat Testi (Yeni Yıl)"; kanca testi: iş durumu `done` | AYNI |
| 7 · `devir-d4a7-evrak-kunye` | 2 / 4; plan satırında `tahsilFisi` yok; numara '' (§6) | 2 / 4 · 2 / 4 | plan satırı deep-equal farkı (tahsil fişi alanı yok); arşiv başvurusu numarası farkı | AYNI |
| 7 · `devir-d4a7-kural-farki-etkin-fis` | 1 / 2; durum 2 ilk adım "kilidi 30.12'ye alın" (§6) | 1 / 2 · 1 / 2 | ilk adım "Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı G…" (Ters Kaydet beklenen) | AYNI |
| 7 · `devir-d4a7-odeme-sozu` | 3 / 3 KORUMA (§6) | 3 / 3 · 3 / 3 | — | AYNI |
| 7 · `devir-d4a7-on-izleme-nedenleri` | 0 / 3; DURDURUR boş, atanmamis-banka 0 (§6) | 0 / 3 · 0 / 3 | DURDURUR `[]` (ters kayıt, POS); "atanmamis-banka maddesi" yok | AYNI |
| 7 · `devir-d4a7-yenile-okuyucu` | 0 / 2; arayüz dışa aktarılmamış (§6) | 0 / 2 · 0 / 2 | `'undefined' !== 'function'`; takas "Devir Denetimi Tutmadı" | AYNI |
| 8 · `devir-d4a8-kdv-mahsup` | 1 / 5; (1)(2)(4) "expected 1, actual 0"; (3) "kdvMahsupsuzIletisi yok (taban)"; (5) yeşil (§4) | 1 / 5 · 1 / 5 | (1)(2)(4) `0 !== 1`; (3) `kdvMahsupsuzIletisi yok (taban)` `'undefined'` ≠ `'function'`; (5) yeşil | AYNI |

İŞ 1 SONUCU: 16 iddia, 16 AYNI, 0 FARKLI. Hiçbir kırmızı "dosya bulunamadı / modül yüklenmedi / sözdizimi" nedenli değil. Yeni kodda (sınama ağacı) iki TZ yeşilleri: tam test (İş 6) + İş 2 komşu koşusu.

## İŞ 5 — MUTASYON (SONUÇ: 3 iddia, 3 AYNI) (her tur KENDİ ucunda; seyrek kopyalar `/dev/shm/dy1-m6` = t252-d4a6-uc d30be786e, `/dev/shm/dy1-m7` = t252-d4a7-uc 5eb8ca81b, `/dev/shm/dy1-m8` = t252-d4a8-uc 634d859e5)

Betikler turların kendi betikleri; YALNIZ kopya / çıktı yolu değişti (`dy1-d4a678/betik/mutasyon{6,7,8}-dy1.py.txt`; TUR 8 betiğindeki iç `yuk-kilit.sh` sarması çıkarıldı — dış koşu zaten
yuk-kilit altında, iç içe kilit ölçüm beklerken kilitlenirdi). Her betik `kanit.mjs kos` ile koştu; kayıt hükmü "BELİRSİZ (özet satırı tanınmadı)" — betiğin çıktısı TAP değil; sonuç
betiğin JSON'unda (`dy1-d4a678/mut/m6-mutasyon-<TZ>.json`, `m7-mutasyon.json`, `m8-mutasyon-<TZ>.json`) ve kaydın `.log`'unda. Bütün kopyalar koşudan sonra temiz (izlenen dosya farkı 0).

| Tur · betik | Raporda söylenen | Benim koşum UTC | Benim koşum İstanbul | Yaşayan | Sonuç |
|---|---|---|---|---|---|
| 6 · `betik-mutasyon6` (27 mutant) | 25 öldü, M06 + M24 EŞDEĞER (§10) | 25 / 27 öldü | 25 / 27 öldü | M06, M24 (ikisi de raporda gerekçeli EŞDEĞER) | AYNI |
| 7 · `betik-mutasyon` (19 mutant; betik iki TZ'yi kendi koşar) | tur 2: 19 / 19 iki TZ (§7) | 19 / 19 ("ÖLDÜ (iki TZ)") | (aynı koşu) | yok | AYNI |
| 8 · `betik-mutasyon8` (8 mutant: K1–K7 + M02) | tur 2: 8 / 8 iki TZ (§5) | 8 / 8 | 8 / 8 | yok | AYNI |

Yaşayan mutantlar (eksik test adayı): M06 (`general-ledger.mjs` stockOpeningValue devirRun dalı) ve M24 (`devir-worker.mjs` ön denetim DURDURUR denetimi) — TUR 6 §10'un EŞDEĞER gerekçesi
(M06: değer ÷ miktar × miktar kuruş farkı 0; M24: rota aynı listeyle 409 verir, işçi ikinci savunma) bu turda YENİDEN ÜRETİLMEDİ → DOĞRULANMADI (gerekçe), mutantların yaşaması DOĞRULANDI.

## İŞ 3 — KÂHİN (sınama ağacı, iki TZ; `npm run test:kahin-cari` / `test:kahin-defter`; kayıtlar `dy1-d4a678/kahin/`)

| Koşu | Raporda söylenen (TUR 8 §6; TUR 6 §14, TUR 7 §14 aynı) | Benim koşum UTC | Benim koşum İstanbul | Süre | Sonuç |
|---|---|---|---|---|---|
| kâhin cari | 29.333 / 29.333 iki TZ; 7 bilinen sınır, 385 yapım aşaması | GEÇTİ 29.333 / 29.333 (7 bilinen sınır, 385 yapım aşaması; 0 fark, BULGU 0) | GEÇTİ 29.333 / 29.333 (aynı) | UTC 665 sn (≤ 30 dk, bölünmedi) | AYNI |
| kâhin defter | 187 / 187 iki TZ (0 yakalanmayan mutasyon) | GEÇTİ 187 / 187 (0 fark, 0 yakalanmayan mutasyon) | GEÇTİ 187 / 187 | ~7 sn | AYNI |

İŞ 3 SONUCU: 2 iddia, 2 AYNI. Not: kâhin cari UTC ve İstanbul kayıtlarının `commit` alanı (23c2ae9 / ee8d0b6) sınama ağacının o anki ucudur; aradaki commit'ler yalnız `docs/` (ürün kodu ve `test/` f03e2e3fb ile aynı).
