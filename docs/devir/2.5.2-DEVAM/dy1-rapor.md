# DY1 — D4a TUR 6 + 7 + 8 DOĞRULAMA KOŞULARI — RAPOR (TASLAK, adım adım yazılıyor)

Sınama ağacı `/dev/shm/dy1-sin` (dal `dy1-sinama`): `844cd66eb` + `git merge --no-ff t252-d4a8-uc` (634d859e5) → ağaç `eb3c2c7cc7b5840c7b60556d0e92ac34601c7698` (görev metninin beklediğiyle AYNI). Birleşim commit'i f03e2e3fb (ürün kodu değişmez).
Yedek dalı `claude/ajan-252-dy1`. Ham kanıt `docs/kanit/2026-12-04/dy1-d4a678/`.

## SONUÇ (önce bunu okuyun)
D4a TUR 6 + 7 + 8 raporlarının 32 doğrulanabilir iddiası kendi kopyalarımda yeniden koşuldu: **31 AYNI, 1 FARKLI** — FARKLI olan yalnız TUR 8 §16'daki bir RAPOR METNİ etiketi
("red farkı 10 → 14 TZ başına" — sayı doğru ama iki TZ'nin TOPLAMI; TZ başına 5 → 7; DÜŞÜK, belge). **YÜKSEK / ORTA bulgu YOK**; para / defter sayısı, göç ya da veri kaybı farkı YOK.
Eski kod kırmızıları (16 test, iki TZ) raporların söylediği NEDENLERLE kırmızı; tam `npm test` TAM ağaçta 7.103 / 7.103 (0 başarısız / iptal / atlanan; TUR 8 §14b'nin 43 + 14'ü seyrek kopyadandı — doğrulandı);
kâhin cari 29.333 / 29.333 ve defter 187 / 187 iki TZ; muhasebe sürücüsü iki TZ'de tabanla 169 / 171 bayt bayt aynı (değişen yalnız s04, s130 — KDV mahsubu ön denetimiyle duruyor), TUR 8'in kendi koşusuyla 171 / 171;
mutasyon 25 / 27 (M06, M24 raporda EŞDEĞER), 19 / 19, 8 / 8 iki TZ; 354 komşu dosya iki TZ yeşil (raporlardan 208 FAZLA); kaynak tarayıcılar 71 / 71 ve şema kapısı e2e 12 / 12 iki TZ; devirsiz eşdeğerlik 31 / 31 iki TZ.

## SÜREN KOŞU
YOK (10:12 UTC — bütün koşular bitti; eski / mutasyon kopyaları ve /dev/shm/dy1-tmp silindi; sınama ağacı /dev/shm/dy1-sin KALDI).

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

## İŞ 4 — MUHASEBE SÜRÜCÜSÜ (devir senaryoları; sınama ağacı; TZ başına ayrı koşu: `node test/bagimsiz/muhasebe-surucu/kos.mjs --tz <TZ> --program /dev/shm/dy1-sin --cikti <not defteri>/dy1/surucu-<TZ>`)

Taban referansı: TUR 8 §6'nın kullandığı TUR 7 devamı 'yeni' çıktısı (`scratchpad/d4a7/kahin/surucu-yeni` — kod `t252-d4a8-taban` ile bayt bayt aynı; TUR 8 §6) — SALT OKUNDU. Ek referans: TUR 8'in kendi çıktısı
(`scratchpad/d4a8/kahin/surucu-yeni`). Yeni taban koşusu (`/dev/shm/dy1-cal`) GEREKMEDİ (referans çıktılar yerinde, 171 × 2 TZ fark.json). Karşılaştırma `betik/surucu-cmp.py.txt` → `surucu/karsilastirma.txt`;
değişen iki senaryonun fark.json'ları `surucu/UTC-fark/`, `surucu/IST-fark/`; özetler `surucu/ozet-<TZ>.json.gz`.

| İddia (TUR 8 §6 / §16) | Benim koşum UTC | Benim koşum İstanbul | Sonuç |
|---|---|---|---|
| 171 senaryonun 169'u her TZ'de tabanla bayt bayt AYNI; değişen s04 ve s130 | 169 AYNI · FARKLI yalnız `s04-gider-yansitma-stopaj-devir`, `s130-kd-esmm-defter-turu-devir` | aynı (169 / 2, aynı iki senaryo) | AYNI |
| s04 ve s130 KDV mahsubu ön denetimiyle DURUR: "Mayıs 2026 … (Hesaplanan KDV 0,00 TL, İndirilecek KDV 800,00 TL)" / "Kasım 2026 … (2.000,00 / 600,00)"; iki seçenek (`devir`, `devir@sadece_bakiye`) | `durdurur['kdv-mahsup-yapilmamis · …Mayıs 2026 … 0,00 … 800,00…']` = s04 × 2 seçenek; `…Kasım 2026 … 2.000,00 … 600,00…` = s130 × 2 seçenek | aynı | AYNI |
| TUR 8'in kendi koşusuyla tekrarlanabilirlik | 171 / 171 bayt bayt AYNI | 171 / 171 AYNI | AYNI |
| geçti / denetim 19.310 / 19.924 · başarısız 170 · atlanan 444 (iki TZ toplamı) | 9.655 / 9.962 · 85 · 222 | 9.655 / 9.962 · 85 · 222 | AYNI (toplam 19.310 / 19.924 · 170 · 444) |
| ozet.say AYNI 18.836 · U 474 · P 24 · K 90 · R 24 · SINIFLANMADI 8 · ÖLÇÜLEMEDİ 422 · SUSMA 22 (iki TZ) | 9.418 · 237 · 12 · 45 · 12 · 4 · 211 · 11 | aynı | AYNI (her biri tam yarısı) |
| red farkı 10 → 14 — raporda "TZ başına" etiketli (§16 tablo başlığı) | 7 | 7 | SAYI AYNI, ETİKET FARKLI: 14, TUR 8'in iki TZ'yi tek koşuda yazdığı özetin TOPLAMI (TUR 8 `ozet.json`: `tz` [UTC, Europe/Istanbul], `redFark` 14); TZ başına 7 (taban 5). §16'daki öbür satırlar da (19.310 / 19.924 vb.) iki TZ toplamıdır. Yalnız rapor metni — program / sayı hatası DEĞİL (DÜŞÜK, belge) |

Süreler: UTC 07:52–08:07 (yük kilidi 07:12–07:52 ölçümü bekledi), İstanbul 08:07–08:17 (her biri ≤ 30 dk; bölünmedi). Koşu sırasında 1 dk yük 5–10 (başka ajanların kâhin / sürücü koşuları da vardı) — sonuç sayılar / bayt, ölçüm DEĞİL.
İŞ 4 SONUCU: 5 iddia AYNI; 1 rapor metni etiketi FARKLI (sayılar doğru, "TZ başına" yerine "iki TZ toplamı").

## İŞ 6 — TAM `npm test` (TAM sınama ağacı `/dev/shm/dy1-sin`, seyrek DEĞİL; UTC; `--test-concurrency=1`; package.json "test" kümesi `test/**/*.test.mjs` = 786 dosya, LC_ALL=C sıralı, 197 / 197 / 197 / 195)

Betik `betik/betik-tam-dy1.sh.txt` (TUR 8 betik-tam8 yöntemi; parça sınırı 3000 sn; TMPDIR=/dev/shm/dy1-tmp); liste `tam/tam-liste.txt`, parça listeleri `tam/tam-parca-<n>.txt`; kayıtlar `tam/dy1-tam-p<n>.json` + `.log.gz`.
786 dosya = TUR 8'in 783'ü + çalışma dalının (844cd66eb) üç dosyası (`bkt2-canli-imlec-252`, `bkt2-grup-tahsilat-acilis-252`, `kilit4b1-tablo-252`). Parçalar koşarken ağaçta yalnız `docs/` commit'leri oldu (`git diff --stat f03e2e3fb HEAD -- server client test package.json` BOŞ).

| Parça | Zaman (UTC) | Süre | Sonuç | Kayıt commit'i |
|---|---|---|---|---|
| 1 / 4 | 06:05–06:19 | 861 sn | GEÇTİ 1.863 / 1.863 | f03e2e3 |
| 2 / 4 | 07:01–07:23 (06:31–07:01 ana oturumun ölçüm kilidini bekledi) | 1.342 sn | GEÇTİ 1.577 / 1.577 | ee8d0b6 |
| 3 / 4 | 07:52–08:18 (07:23–07:52 ölçüm kilidi) | 1.772 sn (1 dk yük 5–10: başka ajanların kâhin / sürücü koşuları) | GEÇTİ 2.020 / 2.020 | 0498a4a |
| 4 / 4 | 08:18–08:35 | 990 sn | GEÇTİ 1.643 / 1.643 | a4cf68f |
| **TOPLAM** | | 4.965 sn | **7.103 / 7.103 GEÇTİ — 0 başarısız, 0 iptal, 0 atlanan** | |

KIRMIZI YOK → (a) / (b) / (c) tablosu boş. Hiçbir parça 30 dk'yı aşmadı (en uzun 29,5 dk, yük altında). TUR 8 §14b'nin seyrek kopyadaki 43 kırmızı + 14 iptali TAM ağaçta YOK (raporun "hepsi eksik klasör" açıklaması DOĞRULANDI).
Şema kapısı / geri yükleme komşuları bu kümede ve YEŞİL: `sema-kapisi-bs7.test.mjs`, `banka-210-gg-geri-yukle`, `geri-yukleme-uyari-244`, `isgecmisi-230-geri-yukleme-yetki`, `whatsapp-dk8-bekletti-geri-yukleme-248`, göç sabitleyen testler (`devir-d4a1-goc`, `devir-d4a2-goc`, `donmus-defter-*`, `kural-farki-kapi-disi-250`) ve `devir-d4a6-v251-zincir` (54 → 63).

## İŞ 7 — KAYNAK TARAYICILAR (ders 58) ve CI LİSTESİ

Komut: `node --test --test-concurrency=1 test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs` (sınama ağacı; kayıtlar `kaynak/`).

| Koşu | UTC | İstanbul | Sonuç |
|---|---|---|---|
| beş kaynak tarayıcı (ayrı kayıt) | GEÇTİ 71 / 71 | GEÇTİ 71 / 71 | yeşil (tam testte de UTC'de yeşil) |
| şema kapısı e2e `npm run test:sema-kapisi-bs7` (göç 60–63 komşusu; PLAYWRIGHT_BROWSERS_PATH=…/pw-1194) | GEÇTİ 12 / 12 | GEÇTİ 12 / 12 | yeşil (`sema/`) |

'CI LİSTESİNE EKLENECEK' bölümleri: TUR 6 §23 "YENİ e2e YOK", TUR 7 §24 "YOK", TUR 8 §21 "Yok" — üç turun yeni testlerinin hepsi `test/**/*.test.mjs` (npm test kümesi; CI'de kendiliğinden koşar; tam testte 786 dosya içinde koştu).
`ci-kapi-listesi` testi ("Doğrulama Kapısı — beklenen liste ↔ CI adımları", "Bağımsız kâhinler iş akışında koşar", "Uzun Doğrulama Kapısı — beklenen liste ↔ matris") iki TZ'de YEŞİL: eklenmesi gereken / eksik adım YOK. Ekleme yapılmadı.

## İŞ 2 — KOMŞULAR (ders 10 — `git grep` taraması; sınama ağacı)

Değişen ürün dosyaları (`git diff --name-only 844cd66eb HEAD -- server client`, 19 dosya; `client/` YOK): `server/lib/bank/{accounts,collections}.mjs`, `server/lib/devir/{apply,devir-worker,iletiler,kurallar,plan-reader,plan,preflight}.mjs`,
`server/lib/{general-ledger,integrity,ledger-opening,migrations,obligation-input,stock-valuation}.mjs`, `server/routes/{cheques,devir,ledger,report-center}.mjs`.
Tarama anahtarları (`komsu/anahtar-say.txt`, her biri `git grep -l -F -- <anahtar> -- test`): 19 modül yolu (ör. `lib/integrity.mjs`, `devir/preflight.mjs`, `routes/report-center.mjs`), farktaki dışa açık adlar (`pruneNewYear`, `degismezFarklari`,
`devirCarriedAccountRun`, `cardPricesAtCut`, `cutPricesOf`, `linksAfter`, `linksAfterTwoFiles`, `kdvMahsupsuzAylar`, `kdvMahsupsuzIletisi`, `stockOpeningValue`, `__devirUygulamaTest`), raporların adını verdiği iç adlar
(`CHEQUE_BOND_SQL`, `reverseFirst`, `preflightFacts`, `devirPreflight`, `tersKayitKSonrasi`, `devirTakasIletisi`, `tahsilFisi`, `etkinFisler`), durma kodları (`pos-bekleyen`, `atanmamis-banka`, `ters-kayit-k-sonrasi`, `kdv-mahsup-yapilmamis`,
`aralik-mahsubu`), göç 60–63'ün tablo / sütun adları (`payment_openings`, `stock_price_history`, `vat_invoice_openings`, `devir_role`), `/api/admin/devir`, `sema-kapisi`, ve "geri yükle / restore" geçen bütün testler (yedek komşusu);
yardımcı / fikstür dosyalarından (ör. `fixtures/devir-d4a-yeni-yil.mjs`, `devir-d4b1-ortak.mjs`) onları içe aktaran testlere üç adım kapanış. Sonuç `komsu/komsu-test.txt` = 328 test dosyası.

Raporların listeleri (`komsu/raporlar.txt` = 146 dosya: TUR 6 `d4a6-is*/` kayıtlarının komut satırları + `komsu-listesi*.txt`, TUR 7 §16a, TUR 8 §2 TARAMA [`test/devir-*.test.mjs` + üç kilit dosyası]) ile karşılaştırma:
- RAPORLARDA OLUP TARAMAMDA OLMAYAN 26 dosya (raporlar API yolu / rapor adı üzerinden bulmuş: `banka-210-*` 11, `kdv-ozeti-*` 4, `mi2-*` 2, `cek-ciro-217`, `s160-iptal-yollari-250`, `s231-*` 2, `yaslandirma-carisiz-evrak-250`, `hakem-k8-kredi`,
  `defter-243-ux24-toplam`, `banka-220-tahsile-ver-isaret`, `devir-d4a6-tablodan-aktar`) → birleşime EKLENDİ.
- TARAMADA OLUP RAPORLARDA OLMAYAN 208 dosya (`komsu/benim-fazla.txt`; çoğu `banka-*` 28, `whatsapp-*` 21 (geri yükleme), `supheli-*` 10, `c6h-*` 10, `kasa-*` 8, `tyk-*` 7, `goc-*` 7, `defter-*` 6 …) — bunlar raporların
  komşu koşularında YOKTU; UTC'de turların tam testlerinde koşmuşlardı, İSTANBUL'da ilk kez burada koştu.
- BİRLEŞİM `komsu/komsu-son.txt` = 354 dosya (hepsi npm test kümesinde).

| Koşu | Dosya | Sonuç | Süre | Kayıt |
|---|---|---|---|---|
| UTC | 354 | tam testin parçalarında (İş 6; aynı ağaç, aynı ürün / test kodu) — 0 kırmızı | — | `tam/dy1-tam-p<n>` |
| İstanbul parça 00 | 181 | GEÇTİ 1.703 / 1.703 | 1.087 sn | `komsu/dy1-komsu-Istanbul-p00` |
| İstanbul parça 01 | 173 | GEÇTİ 2.033 / 2.033 | 1.601 sn | `komsu/dy1-komsu-Istanbul-p01` |

Raporların komşu iddiaları (TUR 6 §3: 129 / 129 · 130 / 130, 10 / 10 · 225 / 225, 453 / 454 → 92 / 92, 361 / 361, 347 / 347; TUR 7 §6 802 / 803 → düzeltildi; TUR 8 §4 548 / 554 → beklenti güncellendi): bu ağaçta
iki TZ'de komşuların HEPSİ yeşil → raporların "son hâl yeşil" iddiaları AYNI. (Ara kırmızılar — `devir-d4b2-ileti`, `devir-d3-ileti`, `devir-d3-olgu` beklentileri — raporlarda düzeltilmiş olarak anlatılıyor; son kodda yeşiller.)
İŞ 2 SONUCU: komşu listesi raporlarınkinden GENİŞ (208 FAZLA, 26 EKSİK — ikisi de birleşimde koştu); 0 kırmızı, iki TZ.

## İŞ 8 — DEVİRSİZ EŞDEĞERLİK (zaman kaldı; sınama ağacı ↔ 844cd66eb; HIZ ÖLÇÜMÜ DEĞİL)

Yöntem: TUR 8 §15 kendi betik vermiyor (kâhin / sürücü / §6b'ye dayanıyor); en geniş devirsiz okuma kümesi TUR 6 §9'un `betik-olc-esdeger6.mjs`'i (31 okuma yolu: Ana Defter, Mutabakat, Şüpheli Alacaklar, Evrak, KDV Özeti,
Stok Durumu / Hareketleri / Özet, Cari Bazında / Taksit Tahsilatları, Cari Listesi, Vade Takip, 40 cari / evrak kartı, Banka, tek borç sırası türetmesi, 519 beklenen) — AYNEN kullanıldı. Veri: ana oturumun
`ana-kabul/temiz-100k` verisinin KOPYASI (`/dev/shm/dy1-veri/k`, her koşuda taze, sonra silindi; aslına yazılmadı), now 2026-10-08T12:00:00+03:00; her kod kendi kopyasında göçle açılır; admin parolası koşuya
özgü geçici parola (openssl rand, yalnız bellekte; `betik/parola.mjs.txt` yalnız kopyanın admin satırına yazar — TUR 8 olc8'in adımı). Eski = 844cd66eb (`/dev/shm/dy1-cal`, seyrek), yeni = sınama ağacı. Sıra UTC eski önce,
İstanbul yeni önce. yuk-kilit altında (ölçüm kilidine yol verdi; 09:42–09:55 bekledi). Betik `betik/esdeger-dy1.sh.txt`, karşılaştırma `betik/esdeger-cmp.py.txt` → `esdeger/karsilastirma.txt`.

| TZ | Yol | AYNI (sha + bayt, zaman alanları hariç) | FARKLI / HATA |
|---|---|---|---|
| UTC | 31 | 31 | 0 |
| Europe/Istanbul | 31 | 31 | 0 |

İŞ 8 SONUCU: devirsiz 100 bin veride 31 / 31 okuma yolu iki TZ'de eski (844cd66eb) = yeni (sınama ağacı) — üç turun ürün kodu devirsiz dosyanın hiçbir okunan sayısını değiştirmiyor (TUR 6 §9, TUR 7 §10, TUR 8 §15 iddialarıyla AYNI).
Devirli eşdeğerlik (TUR 8 §6b: mahsuptan sonra devir + yeni yıl Mutabakatı 92 / 92) bu işte YAPILMADI (ölçüm düzeneği; ana oturumda).

## DENENMEYEN
- Yeni testlerin sınama ağacında AYRI iki TZ yeniden koşusu (görev metni: ana oturumun işi) — yeni testler UTC'de tam testte, İstanbul'da komşu koşusunda (354 dosya; yeni 14 test dosyasının hepsi listede) YEŞİL.
- HIZ ölçümü, ekran yürüyüşü, devirli 100 bin eşdeğerlik / sınıf tablosu (TUR 8 §6b) — ölçüm düzeneği ana oturumda.
- `test/kilit-mutasyon-251.mjs` (TUR 7 §16a / §21: npm test kümesinde değil, elle koşulan betik) — koşulmadı (TUR 7'de de DOĞRULANMADI).
- Eski kod kırmızısı, raporların "—" yazdığı BİLEREK değişen beklentiler için (TUR 7: `devir-d4b1-uygula`, `kilit2-ileti-adimlari-251`, `devir-d3-ileti`; TUR 8: `devir-d3-ileti`, `devir-d3-olgu`, `devir-d3-ileti-tum`) — raporlarda kırmızı iddiası yok.

## DOĞRULANMADI
- M06 ve M24'ün EŞDEĞER gerekçesi (TUR 6 §10) — mutantların yaşaması iki TZ'de yeniden görüldü; "gözlenemez" gerekçesi ayrıca üretilmedi.
- Koşu sırasında 1 dk yük zaman zaman 4'ün üstündeydi (07:01'de ve 07:52–08:17 arası 5–10; ölçüm kilidi bırakılınca bekleyen kuyrukların — benim ve başka ajanların — birlikte başlaması). Bu koşular SAYI / BAYT doğrulamasıdır,
  ölçüm değildir; sonuçları etkilemez ama "yük > 4'te yeni yük başlatma" kuralına bu anlarda tam uyulamadı (koşular kilitte zaten sıradaydı).

## BİLİNEN SINIRLAR / NOTLAR
- `kanit.mjs kos` kayıtlarının `commit` alanı sınama ağacının o anki ucudur; aradaki commit'lerim yalnız `docs/` (`git diff --stat f03e2e3fb HEAD -- server client test package.json` BOŞ).
- Mutasyon ve eşdeğerlik betiklerinin kanıt kaydı hükmü "BELİRSİZ (özet satırı tanınmadı)" — çıktı TAP değil; sonuç betik JSON'unda (çıkış kodu 0).
- e7 kancalı koşu: TUR 7'nin eski kopyaya koyduğu YALNIZ `boz:"bag"` test kancası hunk'ı (`betik/d4a7-kanca-yalniz.patch.txt`); kabul süzgeci hunk'ı (ürün düzeltmesi) eski kopyaya girmedi. Kancasız ve kancalı sonuç aynı (1 / 9).
- e6: TUR 6 §24'e uygun olarak yeni testlerle birlikte değişmiş yardımcı `test/fixtures/devir-d4a-yeni-yil.mjs` de eski kopyaya kondu (yeni testler onu içe aktarıyor).

## KOPYALAR
Kurulan: `/dev/shm/dy1-sin` (TAM sınama ağacı, dal `dy1-sinama` — KALDI), `/dev/shm/dy1-e6`, `/dev/shm/dy1-e7`, `/dev/shm/dy1-e8`, `/dev/shm/dy1-m6`, `/dev/shm/dy1-m7`, `/dev/shm/dy1-m8`, `/dev/shm/dy1-cal` (844cd66eb seyrek),
`/dev/shm/dy1-veri/k` (veri kopyası), `/dev/shm/dy1-tmp`. Silinen (TAM yolla; `git worktree remove --force` + `git worktree prune`): `/dev/shm/dy1-e6`, `/dev/shm/dy1-e7`, `/dev/shm/dy1-e8`, `/dev/shm/dy1-m6`,
`/dev/shm/dy1-m7`, `/dev/shm/dy1-m8`, `/dev/shm/dy1-cal`, `/dev/shm/dy1-tmp` (`rm -rf`), `/dev/shm/dy1-veri` (betiğin kendisi: `rm -rf /dev/shm/dy1-veri/k` + `rmdir`). Ham çıktılar not defterinde
`/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/dy1/` (kanit kayıtları `dy1/kanit/2026-12-04/`, konsol `dy1/cikti/`, sürücü çıktıları `dy1/surucu-<TZ>/`).

## ANA OTURUMUN YENİDEN KOŞMASI İÇİN EN KISA PARÇALAR
1. (5 sn) Eski kod kırmızısı TUR 8: `git -C /home/user/ofis---y-netimi worktree add --detach <yeni yol> t252-d4a8-taban`, `git show t252-d4a8-uc:test/devir-d4a8-kdv-mahsup.test.mjs > <yeni yol>/test/devir-d4a8-kdv-mahsup.test.mjs`,
   node_modules bağlantısı, `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test --test-concurrency=1 test/devir-d4a8-kdv-mahsup.test.mjs` → beklenen 1 / 5 (`0 !== 1` × 3, `kdvMahsupsuzIletisi yok (taban)`); kaydım `eski/dy1-e8-yeni-UTC.json`.
2. (8 sn) Kaynak tarayıcılar: `cd /dev/shm/dy1-sin && TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test --test-concurrency=1 test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs` → 71 / 71 (`kaynak/dy1-kaynak-tarayici-Istanbul.json`).
3. (~7 sn) `cd /dev/shm/dy1-sin && TZ=UTC npm run test:kahin-defter` → 187 / 187.
4. (TAM test parçası; en kısa p4 ~17 dk) `bash docs/kanit/2026-12-04/dy1-d4a678/betik/betik-tam-dy1.sh.txt /dev/shm/dy1-sin yeniden 4` (liste not defterinde `dy1/tam-liste.txt`; depoda `tam/tam-liste.txt`) → 1.643 / 1.643 (`tam/dy1-tam-p4.json`).
