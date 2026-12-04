# DY2 — D4a TUR 9 doğrulama koşuları (rapor)

## SONUÇ
- Sekiz işin hepsi koşuldu (DENENMEYEN iş yok). TUR 9 raporunun yeniden koşulan 31 iddiasının 31'i AYNI çıktı; sayıyla FARKLI iddia YOK, YÜKSEK bulgu YOK.
- Eski kod kırmızıları (5 test, iki TZ) raporun söylediği nedenlerle (10 / 20; sur7 ve kdv-devreden eskide de yeşil); sınama ağacında 20 / 20 iki TZ. Kâhin cari 29.333 / 29.333 ve defter 187 / 187 iki TZ; sürücü `ozet.say` tabanla birebir, 171 fark.json'un 169'u bayt aynı, 2'si yalnız KDV iletisinin yeni yeri; mutasyon 9 / 9 yakalandı iki TZ (yaşayan YOK); tarayıcılar 71 / 71 iki TZ; devirsiz eşdeğerlik 5 / 5 özet aynı iki TZ ve 100 bin kabul sayıları raporla aynı.
- TAM `npm test` (TAM ağaç, UTC, dört parça): 7.135 / 7.135, kırmızı YOK — TUR 9'un koşulmamış parça 4'ü ve düzeltilmiş koddaki parça 1'i kapandı; sayı DY1'in 7.103'ü + 12 (bkt3) + 20 (TUR 9) ile birebir açıklandı.
- Küçük farklar / eklemeler (yeniden üretildi, sayı değiştirmiyor): (1) komşu taraması doğrudan değil GEÇİŞLİ yapılmalı — `devir-d4a4-kapi` general-ledger'a `routes/ledger.mjs` üzerinden bağlı (uzaklık 2); uzaklık 1–2'deki 122 dosya iki TZ 1.173 / 1.173; (2) M9'un İstanbul'daki örnek kimlik türü raporla farklı (DY2: 6 koşuda hep `-alacak-toplami`; rapor: `kalem-line`) — yakalanma ve neden sınıfı aynı; (3) M2'de devir denetim iletisinin "İlk 3 fark" SIRASI TZ'ye göre değişiyor (DÜŞÜK gözlem); (4) "Yevmiye Aralık 2026 0 satır": veride Ekim 2026'dan sonra hareket yok (veriyle tutarlı; eşdeğerlik için Ekim 2026 eklendi — aynı); (5) çalışma dalı 0bac24b4c tek başına 100 bin veride devri "Devir Denetimi Tutmadı" ile durduruyor (TUR 6–8'in kapsamı; TUR 6–9 tek birleşimle girmeli).

Sınama ağacı `/dev/shm/dy2-sin` = 0bac24b4c + `t252-d4a9-uc` (82d0fe5df) birleşimi; `HEAD^{tree}` = f50c34d8bad5e64f9f3c3d94d41ad22baf4f33bb (görev metniyle AYNI).
Eski kopya `/dev/shm/dy2-e9` = `t252-d4a9-taban` (634d859e5), seyrek (server, client, test, tools, docs/kilavuz, .claude, package*.json); yalnız TUR 9'un beş yeni testi + `test/fixtures/devir-d4a9-ortak.mjs` kopyalandı (`devir-d4a8-kdv-mahsup`, `devir-d3-plan` ESKİ hâlleriyle — ders 51).
Koşu sarıcısı: `docs/kanit/2026-12-04/dy2-d4a9/betik-kos.sh.txt` (TZ, `LANG=C.UTF-8`, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `TMPDIR=/dev/shm/dy2-tmp`, `KANIT_DIR`, `yuk-kilit.sh`, `timeout`, `tools/kanit.mjs kos`).
Ham kanıt: `docs/kanit/2026-12-04/dy2-d4a9/` (kanit.mjs `.json` + `.log` kayıtları; `kosu-gunluk.txt` başla / bitti saatleri ve yük).

SÜREN KOŞU: YOK (son koşu `dy2-tam-p4` 12:16 UTC'de bitti; hepsi commit + yedek dalında). Bölümler iş sırasıyla değil bitiş sırasıyla yazıldı (§6 en sonda).

## 1. ESKİ KOD KIRMIZILARI (iş 1)
Komut (her kopya, her TZ): `node --test --test-concurrency=1 test/devir-d4a9-kg17.test.mjs test/devir-d4a9-ileti.test.mjs test/devir-d4a9-sur7.test.mjs test/devir-d4a9-kdv-ileti.test.mjs test/devir-d4a9-kdv-devreden.test.mjs`
Kayıtlar: `dy2-eski-yeni5-utc`, `dy2-eski-yeni5-ist` (eski kopya); `dy2-sin-yeni5-utc`, `dy2-sin-yeni5-europe-istanbul` (sınama ağacı).

| test | raporda (§3) eski UTC · İst | DY2 eski UTC · İst | raporda yeni | DY2 sınama UTC · İst | kırmızı NEDENİ (DY2 iletiden okudu) | sonuç |
|---|---|---|---|---|---|---|
| devir-d4a9-kg17 | 3 / 5 · 3 / 5 | 3 / 5 · 3 / 5 | 5 / 5 | 5 / 5 · 5 / 5 | Hesap Planı Mizanı 120 `debit: 7900` ≠ beklenen 2900 (`credit 5200` ≠ 200); Yevmiye devir günü cari devir maddesi satırları 30 ≠ 10 (15 madde × 2 satır ≠ 5 × 2; "Cari (borç yaz)" / "Devir — Borç Toplamı" …) | AYNI |
| devir-d4a9-ileti | 3 / 4 · 3 / 4 | 3 / 4 · 3 / 4 | 4 / 4 | 4 / 4 · 4 / 4 | tür değiştirme 409 `period-locked` ("… Gerekirse yönetici dönem kilidini açmalı.") ≠ beklenen `devir-account-type` | AYNI |
| devir-d4a9-sur7 (bekçi) | 3 / 3 | 3 / 3 · 3 / 3 | 3 / 3 | 3 / 3 · 3 / 3 | — (eskide de yeşil, rapor böyle diyor) | AYNI |
| devir-d4a9-kdv-ileti | 0 / 7 · 0 / 7 | 0 / 7 · 0 / 7 | 7 / 7 | 7 / 7 · 7 / 7 | yer "Vergi › KDV Mahsup Fişi" ≠ "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur"; 4 ve 49 ayda bütün aylar yazılıyor (kısaltma "ve N ay daha" yok); sonraki mahsup listesi tam ("Mart 2026, Nisan 2026, …" ≠ "Mart 2026 ile Temmuz 2026 arasındaki 5 ay"); Devir Raporu "Ayrıntı" satırı 0 ≠ 1 | AYNI |
| devir-d4a9-kdv-devreden (kilit testi) | (tabanda da tutuyor) | 1 / 1 · 1 / 1 | 1 / 1 | 1 / 1 · 1 / 1 | — | AYNI |
| TOPLAM | 10 / 20 | 10 / 20 · 10 / 20 (çıkış 1 · 1; 10 başarısız, 0 iptal) | 20 / 20 | 20 / 20 · 20 / 20 (çıkış 0 · 0; 0 iptal, 0 atlanan) | kırmızıların hepsi BEKLENEN nedenle (dosya / modül / sözdizimi hatası YOK) | AYNI |

## 2. KOMŞULAR (iş 2 — ders 10; tahminle değil)
TUR 9'un değiştirdiği ürün dosyaları (taban ↔ uç ad farkı, `server` + `client`): `server/lib/general-ledger.mjs`, `server/routes/accounts.mjs`, `server/lib/devir/iletiler.mjs`, `server/lib/devir/preflight.mjs`, `server/lib/devir/report.mjs` (raporun §2'siyle AYNI, 5 dosya; `client/**` yok).

Tarama iki katlı:
- (a) DOĞRUDAN (raporun §3a yöntemi): `test/` altında modül yolunu içe aktaran dosyalar — `general-ledger` 39 (25 `.test.mjs` + 14 araç / yardımcı: mutasyon ve eşdeğerlik araçları, `test/guvenilirlik/defter-olgulari.mjs`, `test/fixtures/hiz-210-eski/report-center.mjs`, `test/e2e/senaryo-ui251-gorunum.mjs`), `routes/accounts` 10, `devir/iletiler` 23, `devir/preflight` 10, `devir/report` 3. general-ledger için raporun "39" sayısı AYNI.
- (b) GEÇİŞLİ (DY2 ekledi; `betik-komsu.py.txt`: `server/`, `test/`, `tools/` altındaki bütün göreli `import` / `import()` bağlarının ters grafiğinde en kısa yol): `npm test` kümesinin 708 dosyası değişen beş modülden birine ulaşıyor (uzaklık 1: 47, 2: 75, 3: 375, 4: 187, 5: 23, 6: 1; liste `komsu-gecisli.txt`). Ortak katman → TAM `npm test` tek yeterli komşu koşusu (iş 6).
- EKSİK BULUNAN (raporun §3 komşu koşusunda yoktu, §3a doğrudan taramasında görünmez): `test/devir-d4a4-kapi.test.mjs` general-ledger'ı DOĞRUDAN içe aktarmıyor — `server/routes/ledger.mjs` üzerinden (uzaklık 2). TUR 9'un ilk tam testindeki kırmızı (§18) tam bu dosyadan çıktı; doğrudan tarama onu yakalayamazdı (raporun §18 kendi tespitiyle AYNI). `devir-d3-uc` da `routes/devir.mjs` üzerinden uzaklık 2. Öneri (ana oturuma; dar test düzeni için): komşu taraması doğrudan değil geçişli yapılmalı, en az uzaklık 2.

| koşu | raporda | DY2 UTC | DY2 İstanbul | sonuç |
|---|---|---|---|---|
| §3 komşu koşusu (7 dosya: `devir-d4a9-kdv-ileti`, `devir-d4a8-kdv-mahsup`, `devir-d3-plan`, `devir-d3-ileti`, `devir-d3-ileti-tum`, `devir-d3-uc`, `devir-d3-uzman`) — kayıt `dy2-sin-komsu67-*` | 67 / 67 · 67 / 67 | 67 / 67 (çıkış 0; 0 iptal, 0 atlanan) | 67 / 67 (çıkış 0) | AYNI |
| uzaklık 1–2 (122 dosya, `komsu-s12.txt`; `devir-d4a4-kapi` ve general-ledger'ı doğrudan içe aktaran 25 test dahil) — kayıt `dy2-sin-komsu122-*` | (raporda bu küme yok) | 1.173 / 1.173 (çıkış 0; fail 0, cancelled 0, skipped 0, todo 0; 10:26 → 10:43) | 1.173 / 1.173 (çıkış 0; fail 0, cancelled 0, skipped 0, todo 0; 10:43 → 10:58) | YEŞİL (raporda karşılığı yok; TUR 9'un iddiasıyla ÇELİŞEN sonuç YOK) |

## 3. KÂHİN (iş 3) — sınama ağacı, iki TZ, CI adımlarıyla aynı komut
| koşu | raporda (§14a) | DY2 UTC | DY2 İstanbul | süre (kanit `sure_sn`) | sonuç |
|---|---|---|---|---|---|
| `npm run test:kahin-defter` — kayıt `dy2-kahin-defter-utc` / `-europe-istanbul` | 187 / 187 (0 fark, 0 yakalanmayan mutasyon) | 187 / 187, çıkış 0 — "ÖZET: 187 denetim, 0 fark, 0 atlanan olay, 0 reddedilen olay, 0 yakalanmayan mutasyon." | AYNI (aynı ÖZET satırı) | ~10 sn | AYNI |
| `npm run test:kahin-cari` — kayıt `dy2-kahin-cari-utc` / `-europe-istanbul` | 29.333 / 29.333 (konsol taban ile yalnız kanıt adı satırında farklı) | 29.333 / 29.333, çıkış 0 — ÖZET satırı TUR 9'un UTC kaydındakiyle (gz) karakteri karakterine AYNI ("121 senaryo, 29718 denetim, 0 fark (BULGU 0), 7 bilinen sınır, 385 yapım aşaması (… Ç5-C 353 …), 0 okuma hatası, 0 yakalanmay…") | 29.333 / 29.333, çıkış 0 — ÖZET satırı UTC'ninkiyle yalnız geçici ham çıktı yolunda farklı | UTC 648 sn · İst 661 sn | AYNI |

## 4. MUHASEBE SÜRÜCÜSÜ (iş 4) — devir senaryoları dahil; sürücü iki TZ'yi kendi içinde koşar
TABAN = `/dev/shm/dy2-t8` = 0bac24b4c + `t252-d4a8-uc` (birleşim çakışmasız; seyrek: server, client, test, tools, docs/kilavuz, .claude, package*.json — bellek için; sürücü başka klasör okumadı, hata yok). Taban ↔ sınama ağacı ürün kodu farkı YALNIZ TUR 9'un beş dosyası (`server`, `client`, `test/bagimsiz`, `tools`, `package.json` ad farkı denetlendi). DY1'in ağacına dokunulmadı.
Komut (TUR 9 `betik-kahin9.sh` 'surucu' ile aynı): `node test/bagimsiz/muhasebe-surucu/kos.mjs --program <kopya> --cikti <klasör>`; sarıcı `betik-surucu.sh.txt`; karşılaştırma `betik-surucu-cmp.py.txt` → `surucu-karsilastirma.txt`; özetler `surucu-taban-ozet.json`, `surucu-yeni-ozet.json`.

| ölçü | raporda (taban · bu tur) | DY2 taban (`dy2-surucu-taban`, 10:27 → 10:40) | DY2 yeni (`dy2-surucu-yeni`, 10:48 → 11:00) | sonuç |
|---|---|---|---|---|
| node:test sayıları | 19.310 / 19.924 · 170 başarısız · 444 atlanan (çıkış 1) — ikisi aynı | 19.310 / 19.924, 170 başarısız, 0 iptal, 444 atlanan, çıkış 1 | 19.310 / 19.924, 170 başarısız, 0 iptal, 444 atlanan, çıkış 1 | AYNI |
| `ozet.say` | AYNI 18.836 · U 474 · P 24 · K 90 · R 24 · SINIFLANMADI 8 · ÖLÇÜLEMEDİ 422 · SUSMA 22 (BİREBİR) | aynı sekiz sayı | aynı sekiz sayı (taban = yeni) | AYNI |
| fark.json (her TZ) | 171; 169 bayt bayt aynı; 2 farklı | UTC 171 · İstanbul 171 | UTC 171 · İstanbul 171; yalnız birinde olan YOK; 169 bayt aynı, 2 farklı (iki TZ) | AYNI |
| farklı iki dosya | `s04-gider-yansitma-stopaj-devir`, `s130-kd-esmm-defter-turu-devir` — yalnız KDV durdurma iletisinin yeni metni | — | aynı iki dosya, her birinde 4 farklı yaprak, HEPSİ `on_denetim/durdurur[0]` (`devir` ve `devir@sadece_bakiye`): gidilecek ekran "Vergi › KDV Mahsup Fişi" → "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" ve `metin`'in 'Yapılacak' cümlesindeki yer ("KDV Mahsubu'ndan" → "Raporlar › KDV Özeti › KDV Mahsup Fi…") | AYNI |

Not: TUR 9 raporu sürücünün iki devir senaryosunun KDV ön denetiminde durduğunu ve KG-17'nin yeni yıl yevmiyesini sürücünün GÖRMEDİĞİNİ yazıyor — DY2 çıktısı da bunu doğruluyor (farklı yaprakların hepsi ön denetim iletisi; yeni yıla geçilmediği için yeni yıl defterinden fark yok). Sürücü KG-17'nin bağımsız kanıtı DEĞİL (raporla AYNI tespit).

## 5. MUTASYON (iş 5)
M1–M8: raporun §14 betiği AYNEN (`betik-mutasyon.py.txt`; yalnız kök `/dev/shm/dy2-mut` ve ortam `LANG`, `TMPDIR` değişti), kopya `/dev/shm/dy2-mut` = `t252-d4a9-uc` (82d0fe5df) seyrek worktree; her mutant uygulanır, test iki TZ'de koşulur, dosya geri yazılır (betiğin `assert orig.count(old) == 1` denetimi sekizinde de geçti — UYGULANAMAYAN yok). Ham: `dy2-d4a9/mutasyon/` (`mutasyon-<ad>-<TZ>.txt`, `ozet.json`, `konsol-sonuc.txt`). 11:01 → 11:02 UTC.
M9: ayrı kopya `/dev/shm/dy2-m9` = 483e628e0^ (2e3f009b3; kimlik düzeltmesinden ÖNCEKİ kod — `server`/`client`/`test` farkı uçla YALNIZ `general-ledger.mjs`'in `if (id < group.id) group.id = id;` satırı + yorumu), test `test/devir-d4a4-kapi.test.mjs`, kayıt `dy2-m9-kapi-utc` / `-europe-istanbul` (+ ders 6 için iki yeniden koşu `-2`, `-3`).

"Yakalandı" = çıkış ≠ 0 ve başarısız > 0; iptal (cancelled) ders 2 gereği BAŞARISIZ sayılır (betiğin `yakalandi` alanı M2 / M3'te iptal yüzünden `false` yazar — rapor da iptali yakalanma saydı).

| mutant | test | raporda UTC · İst | DY2 UTC (çıkış, tests, fail, iptal) | DY2 İstanbul | kırmızı nedeni (DY2 iletiden) | sonuç |
|---|---|---|---|---|---|---|
| M1 gruplama yok | devir-d4a9-kg17 | 2 / 5 başarısız · 2 / 5 | 1, 5, 2, 0 | 1, 5, 2, 0 | "yeni yıl Hesap Planı Mizanı: 120 / 320 / 336 cari başına net …", "devir gününün Yevmiye Defteri: cari başına TEK madde …" | AYNI |
| M2 net işareti yok | devir-d4a9-kg17 | 5 iptal (0 başarısız) · 5 iptal | 1, 5, 0, 5 | 1, 5, 0, 5 | kurulum: "Devir Denetimi Tutmadı" — "120 … (cari): beklenen borç yönünde 400,00 TL, bulunan borç yönünde 1.600,00 TL"; "beklenen alacak yönünde 200,00 TL, bulunan borç yönünde 800,00 TL"; "beklenen borç yönünde 2.500,00 TL, bulunan borç yönünde 9.500,00 TL (ve 7 fark daha)" | AYNI (sayılar raporla aynı; "İlk 3 fark"ın SIRASI iki TZ'de farklı — UTC 200 / 400 / 2.500, İstanbul 2.500 / 400 / 200; aşağıda GÖZLEM) |
| M3 şüpheli 519'a çevrilmez | devir-d4a9-kg17 | 5 iptal · 5 iptal | 1, 5, 0, 5 | 1, 5, 0, 5 | aynı denetim: "120 … beklenen borç yönünde 400,00 TL, bulunan alacak yönünde 200,00 TL"; "519 … beklenen alacak yönünde 50.000,00 TL, bulunan alacak yönünde 49.400,00 TL"; "Mutabakat Testi'nde 120 … (alt defter ↔ Ana Defter): beklenen borç yönünde 2.700,00 TL, bulunan borç yönünde 2.100,00" | AYNI |
| M4 eski sıra (kilit önce) | devir-d4a9-ileti | 1 / 4 · 1 / 4 | 1, 4, 1, 0 | 1, 4, 1, 0 | "devirli dosyada tür değiştirme: 'Devirli Carinin Türü Değiştirilemez' (kilit iletisi DEĞİL)" | AYNI |
| M5 kısaltma yok | devir-d4a9-kdv-ileti | 4 / 7 · 4 / 7 | 1, 7, 4, 0 | 1, 7, 4, 0 | "4 ay: ilk üç ay + 've 1 ay daha' …", "49 ay … kısa cümle …", "sonraki aylar mahsuplu (5 ay) …" (+1) | AYNI |
| M6 rapor ayrıntısı yok | devir-d4a9-kdv-ileti | 1 / 7 · 1 / 7 | 1, 7, 1, 0 | 1, 7, 1, 0 | "Devir Raporu: uzun listede 'Ayrıntı' satırı tam listeyle …" | AYNI |
| M7 eski yer | devir-d4a9-kdv-ileti | 5 / 7 · 5 / 7 | 1, 7, 5, 0 | 1, 7, 5, 0 | "gidilecek yer: Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur …", "1 ay", "2 ve 3 ay …" (+2) | AYNI |
| M8 Excel açılışı Kayıt Tarihi'nde (yarım A) | devir-d4a9-sur7 | 1 / 3 · 1 / 3 | 1, 3, 1, 0 | 1, 3, 1, 0 | "Tahsilat raporları YÜKLEME GÜNÜNDE (A — değişmez): … Aralık 4.000,00, Haziran yok" | AYNI |
| M9 net madde kimliği ilk okunan satırdan | devir-d4a4-kapi | 1 / 2 · 1 / 2 | 1, 2, 1, 0 (3 koşu, üçü de) | 1, 2, 1, 0 (3 koşu, üçü de) | "yalnız cariler: account:devir-2026-cari-account-<uuid>-alacak-toplami süzgeçsizde yok" (6 koşunun 6'sında `-alacak-toplami`) | AYNI (yakalanma ve neden sınıfı); AYRINTI FARKI: raporun İstanbul koşusunda örnek kimlik `…-kalem-line:aentry-…` idi, DY2'nin 3 İstanbul koşusunda hep `-alacak-toplami` — raporun "okuma sırası TZ'ye göre de değişiyor" yorumu DY2'de YENİDEN ÜRETİLMEDİ (hangi satırın ilk okunduğu rastgele UUID'lere bağlı olabilir; yakalanmayı etkilemiyor) |

Sonuç: 9 / 9 yakalandı, iki TZ — raporla AYNI. Yaşayan mutant YOK.
GÖZLEM (DÜŞÜK; yalnız mutant kodunda görüldü, karar ana oturumda): M2'de devrin "Devir Denetimi Tutmadı" iletisindeki "İlk 3 fark" listesinin SIRASI TZ'ye göre değişiyor (aynı üç fark, farklı sıra). Kullanıcıya giden iletinin sırası bozuk defterde bile belirli olmalı mı — bu turun kapsamı dışında; ürün kodu okunmadı.

## 7. KAYNAK TARAYICILAR (iş 7 — ders 58)
Komut: `node --test --test-concurrency=1 test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs`, sınama ağacı; kayıt `dy2-tarayici-utc` / `-europe-istanbul`.
| koşu | raporda | DY2 UTC | DY2 İstanbul | sonuç |
|---|---|---|---|---|
| beş tarayıcı | "TAM `npm test` parçalarında koşar" (§3a; ayrı kayıt yok) | 71 / 71, çıkış 0 (fail 0, iptal 0, atlanan 0) | 71 / 71, çıkış 0 | YEŞİL (rapor iddiasıyla çelişmez) |
| CI LİSTESİ (§17: "eklenecek YOK — beş yeni test `test/**/*.test.mjs` kalıbıyla `npm test`'e girer") | — | `ci-kapi-listesi` YEŞİL: denetimleri ci.yml'deki kanıt kayıtları ↔ kapının `--beklenen` listesi, arayüz senaryoları (e2e) ve `test:kahin-*` betikleri üzerine; `.test.mjs` birim dosyası için ayrı ad İSTEMİYOR. TUR 9'un beş yeni dosyası `.test.mjs` (e2e değil) → listeye ekleme gerekmiyor | aynı | AYNI |
| harf büyüklüğü çakışması (`git ls-files` → `sort -f` → `uniq -di`; iş listesi D BM-CI-2) | — | BOŞ (0 satır) | — | TEMİZ |

## 8. DEVİRSİZ EŞDEĞERLİK (iş 8 — HIZ ÖLÇÜMÜ DEĞİL, yalnız sayıların / özetlerin aynılığı)
Yöntem: TUR 9'un `betik-olc9.mjs`'i AYNEN (İstanbul sürümü = tam hâli; `betik-olc9.mjs.txt` olarak kopyalandı), sarıcı `betik-esdeger.sh.txt`: kod `/dev/shm/dy2-sin` (sin) ve `/dev/shm/dy2-cal` = 0bac24b4c seyrek (cal); veri `scratchpad/ana-kabul/temiz-100k/data`'nın her koşuda taze `/dev/shm/dy2-veri-*` kopyası (aslına yazılmadı; her koşu sonunda TAM yoluyla silindi). Ölçüm kilidi ALINMADI (paylaşılan kilit — `yuk-kilit.sh`); süreler bu yüzden kanıt DEĞİL. Sıra UTC sin → cal, İstanbul cal → sin (11:09 → 11:41). Çıktı `dy2-d4a9/esd/esd-<sin|cal>-<TZ>.json|.log`, karşılaştırma `betik-esd-cmp.py.txt` → `esd/karsilastirma.txt`. Kanit kayıtları `dy2-esd-*` "BELİRSİZ (özet satırı tanınmadı)" — betik node:test değil; alttaki komutun çıkışı 0 (dört koşu).

| okuma (devirsiz, 2026) | raporda (§9) eski / yeni, iki TZ | DY2 UTC sin / cal | DY2 İstanbul sin / cal | sonuç |
|---|---|---|---|---|
| Hesap Planı Mizanı 2026 | 90f4eef994bbba8e (4 koşu aynı) | 90f4eef994bbba8e / 90f4eef994bbba8e (34 hesap) | aynı / aynı | AYNI |
| Yevmiye Aralık 2026 | e0e14bd566730cc4 (0 satır) | e0e14bd566730cc4 / e0e14bd566730cc4 (0 satır) | aynı / aynı | AYNI |
| Cari Mizanı 2026 | 585ba9911cb78056 (1.484 satır) | 585ba9911cb78056 / 585ba9911cb78056 (1.484) | aynı / aynı | AYNI |
| Cari Ekstre (en çok hareketli cari) | b7d4f5a906b556da (97 satır) | b7d4f5a906b556da / b7d4f5a906b556da (97) | aynı / aynı | AYNI |
| Mutabakat | 05b85993a5fdcb75 | 05b85993a5fdcb75 / 05b85993a5fdcb75 | aynı / aynı | AYNI |
| taslak sayısı / silme | — | 424 / 424, başarısız 0 | aynı | AYNI |
| KDV mahsup yanıtları (2021-01 … , 51 ay) | — | sin = cal (bayt) | sin = cal | AYNI |

Sınama ağacının devirli akışı (sin; iki TZ aynı) raporun §8a kabul sayılarıyla: takaslı devir `done`, yeni yıl Mutabakat 92 / 92, kuru koşu kırmızısı YOK; Hesap Planı Mizanı 2027 özeti 98b07878b94d9c7f, Yevmiye 01.01.2027 özeti 954de10bb5cdf911 (§9 "yeni" özetleriyle AYNI); 120 165.538.020,87 / 0; 128 1.690,70 / 0; 190 12.095.185,98 / 0; 320 0 / 276.334.754,90; 336 0 / 42.445.172,96; 519 568.774.566,39 / 607.090.037,55 / −38.315.471,16; Yevmiye 01.01 ilk 200 satırda cari satırı 25; Cari Mizanı 2027 closingDebtor 165.539.711,57, borçlu müşteri 1.060; KDV 'ne oldu' 348 karakter (49 ay, Ekim 2022 – Ekim 2026); devirli carinin tür değiştirmesi 409 `devir-account-type` — HEPSİ AYNI.

GÖZLEM (TUR 9'un iddiası DEĞİL; çalışma dalının durumu): 0bac24b4c (TUR 6–9 olmadan) 100 bin veride (a) ilk ön izlemede KDV durdurma maddesi YOK (sin'de 49 aylık durdurma var — TUR 8'in kuralı), (b) kuru koşu `done` ama kırmızısı var: `devirli-devirsiz-bekleyen` "Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı)" — 336.90 beklenen −38.675.590,36, bulunan 0; 519 beklenen −38.315.471,16, bulunan −76.991.061,52; (c) takaslı devir `stopped` "Devir Denetimi Tutmadı" (Hesap Bazında Devirli = Devirsiz ve Mutabakat Testi (Yeni Yıl)). Sınama ağacında (TUR 6–9 birlikte) üçü de yok. Yani TUR 6–9'un çalışma dalına TEK birleşimle girmesi (görev metnindeki karar) 100 bin verinin devri için de gerekli; çalışma dalı bugün tek başına bu veride devredemiyor. Bu fark TUR 9'a değil TUR 6–8'e ait (DY1 kapsamı); bilgi için.

### 8a. "Yevmiye Aralık 2026 isteği 0 satır — DOĞRULANMADI" notu (yalnız gözlem; ürün kodu okunmadı)
`betik-gozlem-yevmiye.mjs.txt` + `betik-gozlem.sh.txt` (aynı veri, taze kopya, devirsiz, UTC; sin ve cal): `esd/gozlem-sin-UTC.txt`, `esd/gozlem-cal-UTC.txt`.
- Veride Aralık (ve Kasım) 2026 HAREKETİ YOK: fatura `issue_date` en yeni 2026-10-08 (2026-12 satırı 0), `fin_events.date` en yeni 2026-10-08 (0), `plan_entries.date` en yeni 2026-10-06 (0).
- Aynı veride başka okuma: Hesap Planı Mizanı 01.12–31.12.2026 → 34 hesap, dönem borç 0 / alacak 0 (Kasım 2026 da 0 / 0). Yevmiye Aralık 2026 → durum 200, `rows` 0; Kasım 2026 de 0. Bütün yıl (01.01–31.12.2026) ve Aralık 2025 → `rows` 200 (sayfa) + `total`.
- SONUÇ: Aralık yevmiyesinin boş olması veriyle TUTARLI (Aralık'ta madde yok); hata belirtisi DEĞİL. Ama raporun §9 tablosundaki "Yevmiye Aralık 2026" satırı boş raporun özetini karşılaştırıyor — eşdeğerliğe katkısı yok. DY2 ek olarak veride hareketli son ayı karşılaştırdı (aynı strip + sha256 ilk 16 yöntemi): Yevmiye Ekim 2026 sin 8e9ecbdeb5bf17f8 = cal 8e9ecbdeb5bf17f8 (ilk 200 satır + `total` 7.121), Yevmiye 01–08.10.2026 e6b64d89491526a8 = e6b64d89491526a8, Hesap Planı Mizanı Ekim 2026 f9861fb5526b194e = f9861fb5526b194e → AYNI. SINIR: yevmiye yanıtı 200 satırlık sayfa; özet ilk sayfayı + toplam satır sayısını kapsar, 7.121 satırın tamamını değil (İstanbul'da bu ek okuma koşulmadı).

## 6. TAM `npm test` (iş 6 — ders 41)
Sınama ağacı `/dev/shm/dy2-sin` TAM (seyrek DEĞİL; 46.225 izlenen dosya), UTC, `--test-concurrency=1`, `--disable-warning=ExperimentalWarning`; küme package.json "test" ile aynı (`test/**/*.test.mjs` = 792 dosya; `find` listesi node `fs.globSync` sayısıyla aynı), LC_ALL=C sıralı `tam-liste.txt`, dört parça × 198 (`tam/tam-parca-<k>.txt`); betik `betik-tam.sh.txt` (yük-kilit sarıcısı, sınır 5.400 sn, her parça bitince commit + yedek dalı). Koşu boyunca ürün / test kodu = birleşim commit'i cc2b1bd31 (sonraki DY2 commit'leri yalnız `docs/` — `server client test tools package*.json .github .claude` farkı BOŞ, denetlendi).
NOT: p1'in ilk başlatılışı 4 sn sonra DY2 tarafından durduruldu (arka plan aracının 2 saat sınırı zinciri kesebilirdi; ayrık süreçle yeniden başlatıldı) — kaydı silindi, `kosu-gunluk.txt`'te yazılı; sonuç sayılmadı.

| parça | dosya | başla (UTC) | test süresi (`sure_sn`) | sonuç (kanit.mjs + `# tests/pass/fail/cancelled/skipped/todo`) | kırmızı |
|---|---|---|---|---|---|
| 1 | 198 | 11:00:40 | 834 sn | 1.875 / 1.875 GEÇTİ — fail 0, cancelled 0, skipped 0, todo 0 | — |
| 2 | 198 | 11:14:36 | 1.254 sn | 1.578 / 1.578 GEÇTİ — 0 / 0 / 0 / 0 | — |
| 3 | 198 | 11:35:33 | 1.361 sn | 2.017 / 2.017 GEÇTİ — 0 / 0 / 0 / 0 | — |
| 4 | 198 | 11:58:16 | 1.066 sn | 1.665 / 1.665 GEÇTİ — 0 / 0 / 0 / 0 | — |
| **TOPLAM** | 792 | 11:00 → 12:16 | 4.515 sn | **7.135 / 7.135 GEÇTİ — 0 başarısız, 0 iptal, 0 atlanan, 0 todo** | YOK |

KIRMIZI YOK → (a) ileti / (b) çalışma dalında da kırmızı mı / (c) iki yeniden koşu tablosu BOŞ. Hiçbir parça 30 dk'yı aşmadı (en uzun 22,7 dk; yük 3–7 arasında).
Raporun §18'inde DENENMEYEN kalan parça 4 ve düzeltilmiş koddaki parça 1: DY2'nin dört parçası TUR 9'un son kodunu (kimlik düzeltmesi dahil) içeren birleşimde koşuldu → TUR 9'un "parça 4 hiç, parça 1 yalnız düzeltmeden önce" açığı KAPANDI (parça sınırları DY2'de 198'lik; TUR 9'unkiler 197'lik — dosyalar aynı küme + 4 dosya).

DY1 ile karşılaştırma (DY1 TAM testi 7.103 / 7.103, 786 dosya; DY1 yedek dalındaki `tam-liste.txt` ile ad farkı alındı):
| fark kaynağı | dosya | test sayısı |
|---|---|---|
| DY1 toplamı (844cd66eb + TUR 6–8) | 786 | 7.103 |
| + DY1'den sonra çalışma dalına giren YENİ test (`844cd66eb..0bac24b4c -- test`): `bkt3-cari-listesi-tahsilat-acilis-252` | +1 | +12 |
| ± aynı aralıkta DEĞİŞEN testler: `bkt2-grup-tahsilat-acilis-252` (eski 8 → yeni 8), `mi2-grup-ozeti-251` (eski 14 → yeni 14) — eski sürümleri `git show 844cd66eb:` ile alınıp ayrı adla sayıldı, sonra TAM yoluyla silindi | 0 | 0 |
| (aralıktaki 4. dosya `test/e2e/senaryo-bkt3-canli-yukleme-252.mjs` — `npm test` dışı) | 0 | 0 |
| + TUR 9'un beş yeni testi (5 + 4 + 3 + 7 + 1) | +5 | +20 |
| **beklenen** | **792** | **7.135** |
| **DY2 ölçülen** | **792** | **7.135** — AYNI |

## 9. DENENMEYEN / DOĞRULANMADI / SINIRLAR
DENENMEYEN (görev metni gereği ana oturumda — DY2 YAPMADI): yeni testlerin ana oturum yeniden koşusu, HIZ ölçümü (DY2 hiçbir koşuda ölçüm kilidini özel almadı; süreler kanıt değil), ekran yürüyüşü, birleştirme, dar kontrol, BM-D4A9-1 / -2 / -3 ve bulgu 7a'nın değerlendirmesi; raporun öneri yamaları (`*-oneri.patch`) UYGULANMADI, KOŞULMADI.
DENENMEYEN (DY2 kapsamında, nedeniyle):
- Tam `npm test` yalnız UTC (görev metni böyle); İstanbul'da tam test yok — değişen alanın İstanbul kapsamı: uzaklık 1–2 komşu kümesi (122 dosya, 1.173 test) + beş yeni test + 67'lik komşu + tarayıcılar.
- Komşu uzaklığı 3+ olan 586 dosya yalnız tam testte (UTC).
- `test/` altındaki npm test DIŞI araçlar (general-ledger'ı içe aktaran 14 araç: `*-mutasyon.mjs`, `defter-esdegerlik-250.mjs`, `donmus-defter-*`, `devir-d3-hacim.mjs`, e2e `senaryo-ui251-gorunum.mjs` …) koşulmadı (görevde yok; raporun §3a'sı da koşmamış).
- Eşdeğerlik ek okuması (Yevmiye / Hesap Planı Mizanı Ekim 2026) yalnız UTC.
DOĞRULANMADI:
- Raporun M9 için "okuma sırası TZ'ye göre de değişiyor" yorumu (DY2'nin 6 koşusunda örnek kimlik hep `-alacak-toplami`).
- Yevmiye yanıtı 200 satırlık sayfa döndüğü için Ekim 2026 eşdeğerliği ilk sayfa + `total` (7.121) kapsar; bütün satırların bayt eşitliği DEĞİL (Hesap Planı Mizanı Ekim 2026 ve 2026 tümü aynı — dolaylı kanıt).
- KG-17'nin devir kâhini (D0) beklentisi koşulmadı (raporun §14a / §16'sıyla aynı açık).
SINIR: koşular başka ajanların yükü altında (1 dk yük 2–7) yapıldı; sonuç sayılarını etkilemez, süreler kanıt değil.

## 10. ANA OTURUMA
- KULLANICIYA SORULMALI: YOK (para / defter kuralı yorumu gerekmedi).
- BAŞ MİMAR KARARI GEREKİYOR: YOK (öneri, karar değil): dar test / komşu taraması düzeni ders 10 için GEÇİŞLİ yapılabilir — `betik-komsu.py.txt` (değişen modül yolları verilir; uzaklıkla test listesi döker). TUR 9'un ilk tam test kırmızısı (`devir-d4a4-kapi`) uzaklık 2'deydi; doğrudan tarama bulamıyordu.
- DÜŞÜK gözlem (M2 mutantında): devir denetim iletisinin "İlk 3 fark" sırası TZ'ye bağlı — kullanıcıya giden iletinin sırası belirli olmalı mı, devir yerinin sonraki turuna bilgi.
- Bilgi: 0bac24b4c (TUR 6–9'suz çalışma dalı) 100 bin veride devri durduruyor (336.90 / 519 farkı, §8); sınama ağacında yok → TUR 6–9 tek birleşim.

## 11. KOPYALAR, SİLİNENLER, YEDEK DALI
| kopya | ne | durum |
|---|---|---|
| `/dev/shm/dy2-sin` | sınama ağacı (TAM; dal `dy2-sinama`; birleşim cc2b1bd31 + yalnız `docs/` commit'leri) | KALDI (ana oturum için) |
| `/dev/shm/dy2-e9` | eski kopya, `t252-d4a9-taban` seyrek | SİLİNDİ (`worktree remove --force`) |
| `/dev/shm/dy2-t8` | sürücü tabanı, 0bac24b4c + `t252-d4a8-uc` seyrek | SİLİNDİ |
| `/dev/shm/dy2-mut` | mutasyon, `t252-d4a9-uc` seyrek | SİLİNDİ |
| `/dev/shm/dy2-m9` | M9, 483e628e0^ seyrek | SİLİNDİ |
| `/dev/shm/dy2-cal` | 0bac24b4c seyrek (eşdeğerlik ve test sayımı; geçici iki eski test dosyası TAM yoluyla silindi) | SİLİNDİ |
| `/dev/shm/dy2-veri-*` | 100 bin veri kopyaları (her koşu) | her koşu sonunda SİLİNDİ |
| `/dev/shm/dy2-tmp` | testlerin geçici klasörü (iş sonunda 792 MB, 1.234 klasör) | SİLİNDİ |
Sonra `git worktree prune`. Not defteri: `scratchpad/dy2/` (79 MB; betikler, sürücü çıktıları `surucu-taban` / `surucu-yeni`, ham koşu çıktıları) — kanıt olanlar depoda.
Ana ağaç (`/home/user/ofis---y-netimi`) salt okunur kaldı; çalışma dalına / master'a / etiketlere PUSH YOK.

## 12. ANA OTURUMUN YENİDEN KOŞMASI İÇİN EN KISA PARÇA
1. (~10 sn / TZ) Eski kod kırmızısı + yeni yeşil: eski kopyayı yeniden kur (`git worktree add --detach --no-checkout <yer> t252-d4a9-taban`, seyrek checkout, `node_modules` bağlantısı, beş yeni test + `test/fixtures/devir-d4a9-ortak.mjs` kopyası) → `node --test --test-concurrency=1 test/devir-d4a9-kg17.test.mjs test/devir-d4a9-ileti.test.mjs test/devir-d4a9-sur7.test.mjs test/devir-d4a9-kdv-ileti.test.mjs test/devir-d4a9-kdv-devreden.test.mjs` → eski 10 / 20 (kayıt `dy2-eski-yeni5-utc`), `/dev/shm/dy2-sin`'de 20 / 20 (`dy2-sin-yeni5-utc`).
2. (~10 sn / TZ) `cd /dev/shm/dy2-sin && npm run test:kahin-defter` → "ÖZET: 187 denetim, 0 fark, …, 0 yakalanmayan mutasyon" (`dy2-kahin-defter-utc`).
3. (~14 dk) Tam test en kısa parça: `bash docs/kanit/2026-12-04/dy2-d4a9/betik-tam.sh.txt 1` (liste not defterinde `dy2/tam-liste.txt`, depoda `dy2-d4a9/tam-liste.txt`) → 1.875 / 1.875 (`dy2-tam-p1.json`).
