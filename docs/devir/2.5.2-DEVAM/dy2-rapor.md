# DY2 — D4a TUR 9 doğrulama koşuları (rapor taslağı; adım adım yazılır)

Sınama ağacı `/dev/shm/dy2-sin` = 0bac24b4c + `t252-d4a9-uc` (82d0fe5df) birleşimi; `HEAD^{tree}` = f50c34d8bad5e64f9f3c3d94d41ad22baf4f33bb (görev metniyle AYNI).
Eski kopya `/dev/shm/dy2-e9` = `t252-d4a9-taban` (634d859e5), seyrek (server, client, test, tools, docs/kilavuz, .claude, package*.json); yalnız TUR 9'un beş yeni testi + `test/fixtures/devir-d4a9-ortak.mjs` kopyalandı (`devir-d4a8-kdv-mahsup`, `devir-d3-plan` ESKİ hâlleriyle — ders 51).
Koşu sarıcısı: `docs/kanit/2026-12-04/dy2-d4a9/betik-kos.sh.txt` (TZ, `LANG=C.UTF-8`, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `TMPDIR=/dev/shm/dy2-tmp`, `KANIT_DIR`, `yuk-kilit.sh`, `timeout`, `tools/kanit.mjs kos`).
Ham kanıt: `docs/kanit/2026-12-04/dy2-d4a9/` (kanit.mjs `.json` + `.log` kayıtları; `kosu-gunluk.txt` başla / bitti saatleri ve yük).

SÜREN KOŞU: `dy2-surucu-yeni` (10:49 UTC; /dev/shm/dy2-sin; çıktı not defteri `dy2/surucu-yeni`). `dy2-surucu-taban` BİTTİ (10:27 → 10:40).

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
| `npm run test:kahin-cari` — kayıt `dy2-kahin-cari-utc` / `-europe-istanbul` | 29.333 / 29.333 | SÜRÜYOR | SÜRÜYOR | — | — |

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
