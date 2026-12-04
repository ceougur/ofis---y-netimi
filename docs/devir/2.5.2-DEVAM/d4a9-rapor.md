# D4a TUR 9 — rapor (devir yeri; efor high)

Taban `t252-d4a9-taban` = 634d859e5 (D4a TUR 8 ucu). Yedek dalı `claude/ajan-252-d4a9`. Tasarım notu `docs/devir/2.5.2-DEVAM/d4a9-tasarim.md`.

SÜREN KOŞU (07:35 UTC): kâhin cari İstanbul (UTC bitti, 29.333 / 29.333); hız ek ölçümü (UTC, yeni önce, yeni yıl Hesap Planı Mizanı / Cari Mizanı 5 tur soğuk); tam npm test parça 1–2 (sırada). Bitenler commit'li: hız (4 ölçüm), mutasyon (8 × 2), kâhin defter (iki TZ) + sürücü. (Bu satır son commit'te kaldırılır.)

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

## 7. S-SUR7-2 TABLOSU (İş 3 — S-SUR7-2 = A) — BAŞ MİMAR KARARI GEREKİYOR (§12 BM-D4A9-2)
Örnek: Excel'den yüklenen kart, Kayıt Tarihi 15.06.2026, 12.000,00 (3 taksit, ilk vade 15.07.2026), Excel'de ödenmiş 4.000,00, yükleme 03.12.2026; iki TZ aynı. Ham `docs/kanit/2026-12-04/d4a9-is3/`.
| okuma | okuduğu tarih (koddan) | taban (ölçüldü) | A'dan sonra (öneri yamasıyla ölçüldü — kod GİRMEDİ) |
|---|---|---|---|
| Cari Ekstre | cari defter satırı `date` | ödenmiş satırı 03.12.2026 | 15.06.2026 |
| tarihli bakiye (ekstre 01.01–30.11) | aynı satır | Dönem Sonu 12.000,00 | 8.000,00 |
| Cari Mizanı | `allLedgers()` → aynı satır | 01.01–30.11: 12.000 / 0 / 12.000; Aralık: Devir 12.000, Alacak 4.000 | 12.000 / 4.000 / 8.000; Aralık: Devir 8.000, Alacak 0 |
| Vade Takip | aynı satırlar → tek borç sırası | açık 15.08 4.000, 15.09 4.000 | AYNI (arada başka borcu olan carinin olay sırası DENENMEDİ) |
| Cari Bazında Tahsilat | `allLedgers()` → AYNI satır `line.date` | Aralık Açılış 4.000 | yamasız Haziran'a KAYARDI; yamayla (`collectedOn`) Aralık 4.000 AYNI |
| Taksit Tahsilatları | `plan_entries.date` | Aralık 4.000 | AYNI |
| Cari ekranının Tahsilat'ı (BKT-3 dahil) | `plan_entries.date` | Aralık Önceden Ödenen 4.000 | AYNI — BKT-3 ile AYRIŞMA YOK |
Kod girmedi: A'nın defter yarısı için Cari Bazında Tahsilat'ın (YAZILMAZ: `routes/report-center.mjs`) 2 satırı gerekir; yalnız `lib/accounts.mjs` değişirse Tahsilat Haziran'a kayar (A'ya aykırı).
Bekçi testi `test/devir-d4a9-sur7.test.mjs` (Tahsilat okumaları yükleme gününde; veri tabanı satırı; kilitli dönem) 3 / 3 iki TZ; dişi mutant M8 (§14).
Öneri testi (`docs/kanit/2026-12-04/d4a9-is3/devir-d4a9-sur7-oneri.test.mjs.txt`) yamayla devirsiz bölüm 5 / 5 iki TZ (`oneri-sur7-*`); tabanda 2 BEKLENEN NEDENLE kırmızı
(`taban-oneri-sur7-*`: ekstre 03.12 ≠ 15.06; Cari Mizanı Alacak 0 ≠ 4.000).
Kilitli Kayıt Tarihi: yükleme kartı bugün de AÇMIYOR (satır atlanır; ileti AYNEN tasarım §3) → A kilitli dönemi değiştirmez.

### 7a. YENİ BULGU (tabanda; A'dan BAĞIMSIZ) — YÜKSEK önerisi
Devirsiz dosyada K'den SONRA (03.01.2027) yüklenen, Kayıt Tarihi K'den ÖNCE (15.06.2026), ödenmiş kısmı (4.000) olan Excel kartı varken devir kuru koşuda DURUYOR: genel defter ödenmiş
kısmı Kayıt Tarihi'nde (S-KD-3 = B), cari defter yükleme gününde okuyor → K'deki 120 / cari / 519 bakiyeleri ayrışıyor. Ocak'ta geçen yılın kartlarını Excel'den yükleyen müşteride (1 Şubat
devri) olası. Programın cümlesi AYNEN (DEVİR NEDEN DURDU — açık Türkçe, ama 'ne yapmalı' kullanıcıya iş vermiyor):
- başlık "Devir Denetimi Tutmadı"
- ne oldu "Hazırlanan kopyalarda devrin denetimi tutmadı: … İlk 3 fark: 120 Alıcılar (Müşteri Carileri) (cari): beklenen borç yönünde 8.000,00 TL, bulunan borç yönünde 12.000,00 TL; 519
  Eşleştirilecek Açılış Bakiyeleri: beklenen alacak yönünde 8.000,00 TL, bulunan alacak yönünde 12.000,00 TL; …"
- neden "Denetimi tutmayan devir arşivin ve yeni yılın bakiyelerini bozar; devir uygulanmadı. Canlı dosyanızın Mutabakat Testi yeşil; fark devrin hesabında."
- ne yapmalı "Ön İzleme'yi yeniden başlatıp Devir Raporu'nu inceleyin." / "Devir Raporu'nu (PDF) destek ekibine iletin; verilerinizde düzeltilecek kayıt görünmüyor."
Öneri yamasıyla da duruyor (devrin tarih bölmesi `plan_entries.date`'e bakıyor). Tasarım önerisi (sonraki devir turu; `lib/devir/*` izinli): devrin bölmesi Excel açılışını (opening = 1,
devir_run boş) kartın Kayıt Tarihi'yle sınıflar; yeni yılda `plan_entries` satırı Tahsilat okumaları için iz olarak kalır (devir açılışı gibi) — tasarım §3 son paragraf. KULLANICIYA
SORULMALI DEĞİL (para kuralı değişmiyor: S-KD-3 = B ve S-SUR7-2 = A'nın uygulanışı); BAŞ MİMAR KARARI GEREKİYOR (§12 BM-D4A9-3: hangi turda, A yamasıyla birlikte mi).

## 10. KDV İLETİSİ (İş 4 — BM-D4A8-2 / BM-D4A8-3 (2) ve (3)); test `test/devir-d4a9-kdv-ileti.test.mjs` 7 / 7 iki TZ (tabanda 0 / 7 BEKLENEN NEDENLE)
Her ay Hesaplanan 100,00, İndirilecek 0,00 (elle). YER = "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" (önce "Vergi › KDV Mahsup Fişi" — böyle menü yok).
| ay sayısı | başlık | ne oldu (AYNEN, kalıp) | ne yapmalı (AYNEN) | Devir Raporu "Ayrıntı:" |
|---|---|---|---|---|
| 1 | KDV Mahsubu Yapılmamış Ay Var | "Aralık 2026 KDV mahsubu yapılmamış (Hesaplanan KDV 100,00 TL, İndirilecek KDV 0,00 TL)." | "Devirden önce YER ile Aralık 2026'yı mahsup edin, sonra devri yeniden başlatın." | yok |
| 2 | KDV Mahsubu Yapılmamış Aylar Var | iki ay "; " ile | "… ile Kasım 2026'yı ve Aralık 2026'yı sırayla mahsup edin, …" | yok |
| 3 | aynı | üç ay | "… ile Ekim 2026'yı, Kasım 2026'yı ve Aralık 2026'yı sırayla mahsup edin, …" | yok |
| 4 | aynı | ilk üç ay + "; ve 1 ay daha (tam liste Devir Raporu'nun ayrıntısında)." | "Devirden önce YER ile mahsubu yapılmamış 4 ayı, ilki Eylül 2026 ve sonuncusu Aralık 2026 olmak üzere en eskiden başlayarak sırayla mahsup edin, sonra devri yeniden başlatın." | 4 ay |
| 49 (Aralık 2022 – Aralık 2026; 48'i kilitli) | aynı | ilk üç ay + "; ve 46 ay daha (…)" — 317 karakter | kilit: "Aralık 2022 ile Kasım 2026 arasındaki 48 ay Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 30.11.2022 yazıp Kilitle'yi seçin (kilit geriye alınır)." + "… mahsubu yapılmamış 49 ayı, ilki Aralık 2022 ve sonuncusu Aralık 2026 olmak üzere …" | 49 ay (tamListe 4.275 karakter); bütün ileti metni 990 karakter |
Sonraki mahsuplar (5 ay): "Sonraki ayların mahsubu yapılmış (Mart 2026 ile Temmuz 2026 arasındaki 5 ay); önce bu mahsupları en yeniden başlayarak geri alın."
'degismez-vergi' adımı: "Raporlar › KDV Özeti'nde bu hesabın dönemlerini denetleyin"; 'aralik-mahsubu' uyarısı: "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile Aralık mahsubunu yapın".
`DEVIR_TARGETS.kdvMahsup.hedef` = "tax:vat-offset" AYNEN (D5 ekran yönlendirmesinin anahtarı — değişmedi). 100 bin veride önce → sonra uzunluk: §8.
NOT (sonraki tur): S-D4A8-2 = B + C (kullanıcı 04.12 05:56 UTC — yalnız devredilen yılın ayları durdurur, önceki yıllar uyarır, toplu sırayla mahsup düğmesi) bu tura VERİLMEDİ; 49 aylık
durumun durdurur / uyarır ayrımı ve düğme o turda — bu turun kısaltma kuralı (ilk üç ay + sayı) iki listede de kullanılabilir.

## 10a. TUR 8 §18 SENARYOSU (İş 5); test `test/devir-d4a9-kdv-devreden.test.mjs` 1 / 1 iki TZ
| adım | değer (ELLE) |
|---|---|
| Ekim 2026 | satış 1.000 + %20 (Hesaplanan 200), alış 4.000 + %20 (İndirilecek 800) → Ekim mahsubu, devreden 600,00 |
| Kasım / Aralık 2026 | belge yok (kendi KDV hareketi yok; mahsupsuz) |
| ön izleme | durdurur YOK (uyarılar: aralik-mahsubu, yeniden-baslatma, erken-devir); kuru koşu 'done'; takaslı devir 'done' |
| Ocak 2027 satış 700 + %20 | Hesaplanan 140 |
| KDV Özeti Ocak 2027 — devirsiz | Önceki Dönemden Devreden 600,00 TL · Sonraki Döneme Devreden 460,00 TL |
| KDV Özeti Ocak 2027 — devirli | AYNI (devirli = devirsiz) |
Sonuç: ayrışma YOK; eşitlik testle KİLİTLENDİ (tabanda da yeşil — kilit testi; dişi yok sayılmaz: devreden zinciri bozulursa kırılır, DENENEN mutant yok → §15 DOĞRULANMADI).

## 11. v2.5.1 ZİNCİRİ (İş 6) ve X TASARIMI (İş 7)
- İş 6 (v2.5.1 gerçek koduyla üretilmiş veride zincir): bu turda YAPILMADI (zaman kanıt işlerine — 8 → 11 — verildi) → 'SONRAKİ DEVİR TURUNA' (§16).
- İş 7 (X — POS taşıma): TASARIM YAPILDI, KOD YOK — `docs/devir/2.5.2-DEVAM/d4a9-tasarim.md` §X (X.1 kök neden: devir `fin_events`'i budar, `pos_sales`'i tutar → onarım kaynağı bulamayıp
  satışı 'void' yapar; X.2 kaynak satır yeni yılda devir izli KALIR, POS tarafı 108 açılışı (brüt), cari tarafı devrin net maddesinde; TUR 8'in ayrı 108.NN açılışı YAZILMAZ — çift sayım;
  `repair-oneri.patch` GEREKMEZ; X.3 beklenen sayılar TUR 8 deney kopyasından; X.4 nasıl bozulur; X.5 kâhin girdisi; X.6 TUR 10 dosya sınırı).

## 12. BAŞ MİMAR KARARI GEREKİYOR
| no | konu | neden (hangi satır) | en küçük öneri |
|---|---|---|---|
| BM-D4A9-1 | Cari Mizanı'nın Devir sütunu (S-D4A2345-1 = A) | Devir sütunu `finance-report.mjs` trialBalance'ta `date < from` ile; devirli dosyada 01.01 devir satırları dönem içinde (Borç / Alacak'ta) kalıyor; dosya YAZILMAZ listesinde | trialBalance'ta yıl sonu devrinin yazdığı satır (kimlik `devir-<yıl>-…`, `date <= to`) dönemin başı ne olursa olsun Devir sütununa — 1 koşul; yama `docs/kanit/2026-12-04/d4a9-is1/cari-mizani-oneri.patch`, öneri testi 6 / 6 |
| BM-D4A9-2 | S-SUR7-2 = A'nın defter yarısı | Cari Bazında Tahsilat `routes/report-center.mjs` cari-tahsilat aynı satırın `line.date`'ini okur (YAZILMAZ) | `lib/accounts.mjs` (Excel açılışı Kayıt Tarihi'nde + `collectedOn`) + report-center 2 satır (`line.collectedOn || line.date`); yama `d4a9-is3/sur7-oneri.patch`, öneri testi 5 / 5 |
| BM-D4A9-3 | YENİ BULGU 7a (devir duruyor) | devrin tarih bölmesi (`lib/devir/*`) Excel açılışını yükleme gününden sınıflıyor; düzeltme BM-D4A9-2 ile birlikte anlamlı | BM-D4A9-2 ile AYNI turda: bölme Kayıt Tarihi'yle; yeni yılda satır iz (tasarım §3) |

## 13. KULLANICIYA SORULMALI
YOK. (Para / defter kuralı değişmedi: KG-17 = A, S-SUR7-2 = A, S-D4A2345-1 = A, S-KD-3 = B uygulanışı. YENİ BULGU 7a bir uygulama hatası — kural sorusu değil.)

## 15. DOĞRULANMADI / DENENMEYEN
- HAREKETLİ silinmiş carinin (v2.4.7 öncesi veri) devirli dosyada Silinenler'den geri getirilmesi (`restoreDeleted` → kilit iletisi verebilir) — DENENMEDİ (bugünkü sürümde üretilemiyor; eski sürüm verisi gerekir).
- Nasıl bozulur §4 madde 2, 4, 12 (açık kalem + avans eşit), 13 (tamamı şüpheli) DENENMEDİ; madde 5, 8 → İş 6 (yapılmadı); madde 6 → D4c TUR 2.
- Vade Takip'te araya başka borç giren carinin olay sırası (A sonrası) DENENMEDİ.
- §18 eşitliğinin mutantı yok (kilit testi; tabanda da yeşil).
- Ekran görüntüsü: bu tur `client/**`'a dokunmadı; ekran yürüyüşü yapılmadı (ileti metinleri API / rapor satırından okundu) — ana oturumun yürüyüşüne.
- v2.5.1 zinciri (İş 6) YAPILMADI.

## 16. SONRAKİ DEVİR TURUNA / KİLİT 4b-2 / D4c TUR 2 / D5
- SONRAKİ DEVİR TURUNA: İş 6 (v2.5.1 zinciri); X kodu (§X.6 dosya sınırıyla); BM-D4A9-1 / -2 / -3 kararı çıkarsa kodları; S-D4A8-2 = B + C (KDV durdurur / uyarır ayrımı + toplu mahsup düğmesi).
- KİLİT 4b-2'nin görev metnine: devirli dosyada `assertUnlocked` / `lockedSince` devirle gelen ≤ K kartın Kayıt Tarihi yüzünden tetiklenir — bu tur yalnız PUT cari'de sırayı değiştirdi
  (`assertTypeFree` önce), kilit iletisinin METNİNE dokunmadı; `restoreDeleted` hareketli cari yolu açık (§15). Kilit iletisinin tek yerden hesaplanması (S-DKK4A-1 = A) bu sırayı korumalı:
  devir iletisi kilit iletisinden ÖNCE.
- D4c TUR 2 girdisi: yarıda kesilen devir / geri yükleme / Geri Al → yeniden devir sonrası KG-17 net maddeleri aynı mı (türetme — saklı değil; §4 madde 6).
- D5 girdisi: `DEVIR_TARGETS.kdvMahsup.hedef` = "tax:vat-offset" (yönlendirme anahtarı); Devir Raporu'nun yeni "Ayrıntı:" satırı (`tamListe`) ekranda uzun metin — sarma / kaydırma.

## 17. CI LİSTESİ / KILAVUZ / GÖÇ
- CI listesine eklenecek: YOK — beş yeni test `test/**/*.test.mjs` kalıbıyla `npm test`'e girer (ci.yml'de ayrı ad yok).
- Kılavuz metni önerisi (kılavuza dokunulmadı): "Yıl Sonu Devri durursa: KDV mahsubu yapılmamış ay varsa Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur ile en eski aydan başlayarak mahsup edin;
  ay listesi uzunsa tamamı Devir Raporu'nun 'Ayrıntı' satırındadır."
- GÖÇ: YOK (64 kullanılmadı; KG-17 türetme kuralı — saklı veri değişmedi).
