# D4a TUR 9 — rapor (devir yeri; efor high)

Taban `t252-d4a9-taban` = 634d859e5 (D4a TUR 8 ucu). Yedek dalı `claude/ajan-252-d4a9`. Tasarım notu `docs/devir/2.5.2-DEVAM/d4a9-tasarim.md`.

SÜREN KOŞU: (taslak — her bölüm yazıldıkça commit; bu satır son commit'te kaldırılır)

## 0. ÖZET
- İş 0 YAPILDI (tasarım §1–§4). İş 1 (KG-17 A) YAPILDI — yevmiye / Hesap Planı Mizanı; Cari Mizanı'nın Devir sütunu dosya sınırı dışında → BAŞ MİMAR KARARI GEREKİYOR (öneri yaması + testi kanıtta).
- İş 2 (BULGU-1) YAPILDI — dört yolun ölçümünde yalnız tür değiştirme kilit iletisini veriyordu; düzeltildi.
- İş 3 (S-SUR7-2 = A) tablo + bekçi test YAPILDI; defter yarısının kodu dosya sınırı yüzünden GİRMEDİ → BAŞ MİMAR KARARI GEREKİYOR (öneri yaması + testi kanıtta). YENİ BULGU (YÜKSEK önerisi, tabanda):
  K'den sonra yüklenen K öncesi Kayıt Tarihli ödenmiş Excel kartı devri durduruyor.
- İş 4 (KDV iletisi) YAPILDI. İş 5 (§18 küçük senaryo) YAPILDI — devirli = devirsiz, test olarak kilitlendi.
- İş 6 (v2.5.1 zinciri) ve İş 7 (X tasarımı): bkz. §11.

## 1. ÖNCE → SONRA DAVRANIŞLAR
| konu | önce (taban) | sonra |
|---|---|---|
| devirli yeni yıl yevmiyesi (cari devir maddeleri) | her devir satırı ayrı madde (Borç Toplamı, Alacak Toplamı, her açık kalem, şüpheli payı) — küçük senaryoda 15 madde | cari + kontrol hesabı başına TEK net madde "Cari (devir açılışı)" · "Devir Açılışı (Net)" — 5 madde |
| şüpheli devir açılışı | B 128 / A 120 + ayrıca şüpheli cari satırı B 120 / A 519 | B 128 / A 519 (120'den geçmez; net aynı) |
| 2027 Hesap Planı Mizanı 120 / 320 / 336 borç / alacak | 7.900 / 5.200 · 600 / 1.500 · 400 / 100 | 2.900 / 200 · 0 / 900 · 300 / 0 (bakiyeler aynı) |
| devirli carinin türünü değiştirme | 409 kilit iletisi ("… Gerekirse yönetici dönem kilidini açmalı.") — yönetici kilidi açamıyor (çıkmaz) | 409 "Devirli Carinin Türü Değiştirilemez" (devir iletisi) |
| KDV mahsubu yapılmamış ay iletisi — gidilecek yer | "Vergi › KDV Mahsup Fişi" (böyle menü yok) | "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" (aralik-mahsubu uyarısı ve 'degismez-vergi' adımı dahil) |
| uzun ay listesi (100 bin veride 49 ay) | 'ne oldu' bütün aylar (4.775 karakter); 'ne yapmalı' bütün aylar | ilk üç ay + "ve N ay daha (tam liste Devir Raporu'nun ayrıntısında)"; 'ne yapmalı' ilk ve son ay + sayı; Devir Raporu'nda "Ayrıntı:" satırı |
| devirsiz dosya | — | yevmiye / mizan / ekstre / Mutabakat bayt bayt aynı (§9) |

## 2. DEĞİŞEN DOSYALAR (ürün kodu)
| dosya | iş | değişiklik |
|---|---|---|
| `server/lib/general-ledger.mjs` | 1 | journal(): devir satırları (`row.devir === 1`, evrak hariç) cari + kontrol hesabı başına NET tek madde (net > 0 B CH / A 519; < 0 ters; 0 → madde yok; açılış sınıfı); şüpheli payı satırı nete girmez, kaydın "Şüpheli Alacak Devir Açılışı" maddesinin kontrol hesabı alacağı 519 olur. LEDGER_RULE_VERSION artırılmadı (gerekçe tasarım §1 madde 5). |
| `server/routes/accounts.mjs` | 2 | PUT cari: `assertTypeFree` (devir) `assertUnlocked`'tan (kilit) ÖNCE. BKT-2 / BKT-3 satırlarına dokunulmadı. |
| `server/lib/devir/iletiler.mjs` | 4 | `DEVIR_TARGETS.kdvMahsup.ekran` = "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" (`hedef` "tax:vat-offset" AYNEN — D5 yönlendirme anahtarı). |
| `server/lib/devir/preflight.mjs` | 4 | `kdvMahsupsuzIletisi`: 3'ten çok ayda kısaltma (`KDV_AY_KISA`), `tamListe`; 'degismez-vergi' ve 'aralik-mahsubu' adımlarında yeni yol. |
| `server/lib/devir/report.mjs` | 4 | "Devri Durduran Nedenler"de `tamListe` varsa "Ayrıntı:" satırı (ekran = PDF = Excel aynı satırlar). |
Göç YOK (64 kullanılmadı). İş 3'ün kodu girmedi (öneri yaması kanıtta).

## 3. TESTLER (kırmızı nedeni + yeşil, iki TZ; eski = ayrı seyrek kopya `/dev/shm/d4a9-eski/kod`, t252-d4a9-taban)
| test | eski kopyada (UTC · İstanbul) | bu turda (UTC · İstanbul) | kırmızı NEDENİ (iletiden okundu) |
|---|---|---|---|
| `test/devir-d4a9-kg17.test.mjs` (yeni) | 3 / 5 · 3 / 5 | 5 / 5 · 5 / 5 | Hesap Planı Mizanı 120 borç 7.900 ≠ 2.900 (cari ciro taşınıyor); Yevmiye devir günü 15 madde ≠ 5 |
| `test/devir-d4a9-ileti.test.mjs` (yeni) | 3 / 4 · 3 / 4 | 4 / 4 · 4 / 4 | devirli tür değiştirme kodu `period-locked` ≠ `devir-account-type` |
| `test/devir-d4a9-sur7.test.mjs` (yeni; bekçi — A'nın DEĞİŞMEYEN yarısı) | 3 / 3 (bekçi; tabanda da doğru) | 3 / 3 · 3 / 3 | — (dişi: mutant M8 — §6) |
| `test/devir-d4a9-kdv-ileti.test.mjs` (yeni) | 0 / 7 · 0 / 7 | 7 / 7 · 7 / 7 | yer "Vergi › KDV Mahsup Fişi"; 4 ve 49 ayda bütün aylar; "Ayrıntı" satırı yok; sonraki mahsup listesi tam |
| `test/devir-d4a9-kdv-devreden.test.mjs` (yeni; İş 5 kilidi) | (eşitlik bugün de tutuyor — kilit testi) | 1 / 1 · 1 / 1 | — |
| `test/devir-d4a8-kdv-mahsup.test.mjs`, `test/devir-d3-plan.test.mjs` (beklenti BİLEREK güncellendi: yeni yol / cümle) | — | komşu koşusunda yeşil (aşağıda) | — |
Komşu koşusu (İş 4; yeni kod, iki TZ): `devir-d4a9-kdv-ileti`, `devir-d4a8-kdv-mahsup`, `devir-d3-plan`, `devir-d3-ileti`, `devir-d3-ileti-tum`, `devir-d3-uc`, `devir-d3-uzman` → 67 / 67 · 67 / 67
(`docs/kanit/2026-12-04/d4a9-is4/yeni-kdv-*.txt`). Ham: `docs/kanit/2026-12-04/d4a9-is1/`, `-is2/`, `-is3/`, `-is4/`, `-is5/` (eski-* / yeni-* / taban-*; `ara-*` = geliştirme sırasındaki ara ölçüm).

## 4. KG-17 TABLOSU (İş 1; küçük senaryo — tasarım §1; iki TZ aynı)
| | taban | bu tur |
|---|---|---|
| 01.01.2027 Yevmiye madde / satır | 18 / 36 | 8 / 16 |
| cari devir maddeleri | 15 (satır başına) | 5 (cari başına "Cari (devir açılışı)" · "Devir Açılışı (Net)") |
| şüpheli | B 128 600 / A 120 600 + B 120 600 / A 519 600 | B 128 600 / A 519 600 |
| 120 borç / alacak / bakiye | 7.900 / 5.200 / 2.700 | 2.900 / 200 / 2.700 |
| 320 | 600 / 1.500 / −900 | 0 / 900 / −900 |
| 336 | 400 / 100 / 300 | 300 / 0 / 300 |
| 128 | 600 / 0 / 600 | 600 / 0 / 600 |
| 519 | 12.900 / 62.900 / −50.000 | 7.800 / 57.800 / −50.000 |
| Mutabakat (yeni yıl) | yeşil | yeşil |
| Gelir Tablosu'na devirden tutar (6xx / 7xx) | 0 | 0 |
| A'nın ekstresi | 01.01 Borç Toplamı 3.500 · Alacak Toplamı 3.500 · Devir: Borç Yaz (01.09.2026) 2.500 | AYNI (iki satır kalır — G14 (3)) |
Kabul: 120 / 320 / 336 net ✔; şüpheli payı 128'de ✔; Mutabakat yeşil ✔; 6xx / 7xx 0 ✔. 100 bin veride: §8.

## 5. CARİ MİZANI TABLOSU (İş 1 — S-D4A2345-1 = A) — BAŞ MİMAR KARARI GEREKİYOR (§12 BM-D4A9-1)
| Cari Mizanı 2027, A (Devir / Borç / Alacak / Bakiye) | taban | bu tur (kod girmedi) | öneri yamasıyla (deney, kanıt) |
|---|---|---|---|
| 01.01–31.12.2027 | 0 / 6.000 / 3.500 / 2.500 | AYNI | 2.500 / 0 / 0 / 2.500 |
| 03.01.2027'de 100 borç sonrası 04.01–31.12 | — | — | 2.600 / 0 / 0 / 2.600 = devirsiz |
| 01.01–31.12 (100 borç sonrası) | — | — | 2.500 / 100 / 0 / 2.600 |
Öneri testi 6 / 6 (`docs/kanit/2026-12-04/d4a9-is1/oneri-kg17-utc.txt`; test metni `devir-d4a9-cari-mizani-oneri.test.mjs.txt`; yama `cari-mizani-oneri.patch`).

## 6. BULGU-1 TABLOSU (İş 2; tek tablo testi `test/devir-d4a9-ileti.test.mjs`, iki TZ aynı)
| yol | devirli — taban | devirli — bu tur | devirsiz (kilit K) — iki kodda AYNI |
|---|---|---|---|
| tür değiştirme | 409 `period-locked` "Bu carinin 31.12.2026 ve öncesinde (kapatılmış dönem) hareketi var; cari türü değiştirilemez. Kapanmış dönemin mizanı değişirdi. Gerekirse yönetici dönem kilidini açmalı." | 409 `devir-account-type` "Devirli Carinin Türü Değiştirilemez" — "Çok Satırlı Müşteri carisinin 2026 yılından devreden açılış bakiyesi var (yıl sonu devri); türü Müşteri olarak devredildi. Tür Tedarikçi olursa … Gidilecek yer: Cari. Verileriniz değişmedi." | 409 `period-locked` (aynı kilit cümlesi — DEĞİŞMEDİ) |
| cari silme | 409 `account-has-movements` "Bu carinin 3 cari hareketi ve 1 taksit kartı var. Hareketi olan cari silinmez; kullanmayacaksanız Pasife Al ile pasife alın (…)" | AYNI (kilit iletisi yok) | 409 `account-has-movements` (6 cari hareketi) |
| taksit kartı aktarımı | 409 `devir-closed` "Devredilmiş Yıl Değiştirilemez" ("Bu kartın Kayıt Tarihi 01.11.2026 tarihli; bu şirketin 2026 yılı … Gidilecek yer: Ayarlar › Yıl Sonu Devri. Verileriniz değişmedi.") | AYNI | 409 "Bu kartın Kayıt Tarihi 01.11.2026 tarihli; 31.12.2026 ve öncesi kapatılmış (kilitli) dönemdir. Değişiklik için yönetici dönem kilidini açmalı." |
| Silinenler'den geri getirme (hareketsiz cari) | 200 | 200 | 200 |
Sonuç: dört yolun yalnız TÜR değiştirmesi devirli dosyada kilit iletisini veriyordu (kök: devirle gelen kartın Kayıt Tarihi ≤ K → `lockedSince` tetikleniyor, kilit denetimi önce koşuyordu);
silme hareket iletisini (kilitten önce), kart aktarımı devir iletisini zaten veriyordu. DOĞRULANMADI: HAREKETLİ silinmiş carinin (v2.4.7 öncesi veri) devirli dosyada geri getirilmesi
(`restoreDeleted` → `assertUnlocked` — devirle gelen ≤K kart Kayıt Tarihi yüzünden kilit iletisi verebilir; bugünkü sürümde hareketli cari silinemediği için yalnız eski sürüm verisinde) → §15.
