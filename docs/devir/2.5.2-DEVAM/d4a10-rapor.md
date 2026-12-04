# D4a TUR 10 — rapor (TASLAK; adım adım güncellenir)

Taban: `t252-d4a10-taban` = e8d6fbd84. Dal: `claude/ajan-252-d4a10`.

SÜREN KOŞU: İş 5 zincirinin son koşusu (iki TZ, `scratchpad/d4a10/betik/zincir.sh`; çıktı `scratchpad/d4a10/v251/zincir-*.txt`) — kopma olursa yalnız bu koşu yeniden.

## Durum (taslak)
| iş | durum |
|---|---|
| 0 tasarım + yeniden üretim | tasarım notu commit'li; 7a tabanda AYNEN kırmızı; DK B1 / B2 / B7 tabanda iki TZ'de yeniden üretildi (kanıt `d4a10-is0/`) |
| 1 S-SUR7-2 = A defter yarısı + 7a | kodlandı; yeni kodda UTC yeşil (devirsiz + 7a + olağan + araya borç); Cari Listesi için `routes/accounts.mjs` gerekti → BAŞ MİMAR KARARI GEREKİYOR (ayrı commit cb0e8daf7) |
| 2 DK B1 kapı | kodlandı; iki TZ yeşil, tabanda beklenen nedenle kırmızı ('evrak bazında eski sapma') |
| 3 Cari Mizanı Devir sütunu | kodlandı; UTC yeşil (5/5) |
| 4 S-D4A8-2 = B | kodlandı; UTC yeşil (4/4) |
| 5 v2.5.1 zinciri | v2.5.1'in gerçek koduyla üretim (tohum 2510, 3.782 istek, iki şirket × 24 ay); zincir iki TZ'de SONUC AYNI (yalnız S-D4A8-2 = B'nin BİLİNEN FARKI) — son koşu (ilk erişim göçü satırı eklendi) sürüyor |

## 7a — tabanda yeniden üretim (AYNEN)
Tabanda (`/dev/shm/d4a10-eski`, e8d6fbd84, UTC) `test/devir-d4a10-sur7.test.mjs` 7a bölümü kuru koşuda durdu:
"Devir Denetimi Tutmadı" — "Hazırlanan kopyalarda devrin denetimi tutmadı: Arşiv Hesap Bakiyeleri = Planın Kapanış Bakiyeleri (Hesap, Alt Hesap, Cari), Hesap Bazında Devirli = Devirsiz
(Cari, 519, KDV, 6 / 7 Sınıfı) ve Mutabakat Testi (Yeni Yıl). İlk 3 fark: 120 Alıcılar (Müşteri Carileri) (cari): beklenen borç yönünde 8.000,00 TL, bulunan borç yönünde 12.000,00 TL;
519 Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 8.000,00 TL, bulunan alacak yönünde 12.000,00 TL; 120 Alıcılar (Müşteri Carileri) (cari): beklenen borç yönünde 12.000,00 TL,
bulunan borç yönünde 8.000,00 TL (ve 2 fark daha)."

Ara bulgu (yeni kod, ilk koşu): devrin bölmesi düzeltildikten sonra kuru koşu "Mutabakat Testi'nde 120 Alıcılar (alt defter ↔ Ana Defter): beklenen borç yönünde 4.000,00 TL, bulunan borç
yönünde 8.000,00 TL" ile durdu — Cari Listesi (routes/accounts.mjs list) devir kartında yalnız devrin açılışını düşüyor, Excel izini (K'den sonra yüklenmiş açılış) ikinci kez alacak
sayıyordu. Düzeltme cb0e8daf7 (dosya sınırı dışı — aşağıda BAŞ MİMAR KARARI GEREKİYOR).
