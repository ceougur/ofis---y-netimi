# DY2 — D4a TUR 9 doğrulama koşuları (rapor taslağı; adım adım yazılır)

Sınama ağacı `/dev/shm/dy2-sin` = 0bac24b4c + `t252-d4a9-uc` (82d0fe5df) birleşimi; `HEAD^{tree}` = f50c34d8bad5e64f9f3c3d94d41ad22baf4f33bb (görev metniyle AYNI).
Eski kopya `/dev/shm/dy2-e9` = `t252-d4a9-taban` (634d859e5), seyrek (server, client, test, tools, docs/kilavuz, .claude, package*.json); yalnız TUR 9'un beş yeni testi + `test/fixtures/devir-d4a9-ortak.mjs` kopyalandı (`devir-d4a8-kdv-mahsup`, `devir-d3-plan` ESKİ hâlleriyle — ders 51).
Koşu sarıcısı: `docs/kanit/2026-12-04/dy2-d4a9/betik-kos.sh.txt` (TZ, `LANG=C.UTF-8`, `HUKUK_LICENSE_URL=http://127.0.0.1:9`, `TMPDIR=/dev/shm/dy2-tmp`, `KANIT_DIR`, `yuk-kilit.sh`, `timeout`, `tools/kanit.mjs kos`).
Ham kanıt: `docs/kanit/2026-12-04/dy2-d4a9/` (kanit.mjs `.json` + `.log` kayıtları; `kosu-gunluk.txt` başla / bitti saatleri ve yük).

SÜREN KOŞU: (1) `dy2-sin-komsu122-utc` → `-europe-istanbul` (10:26 UTC başladı; komşu seviye 1–2, 122 dosya; kanıt `dy2-d4a9/dy2-sin-komsu122-*`); (2) `dy2-surucu-taban` (10:27 UTC; /dev/shm/dy2-t8; çıktı not defteri `dy2/surucu-taban`).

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
