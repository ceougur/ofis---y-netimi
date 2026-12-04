# D4a TUR 9 — rapor (devir yeri; efor high)

Taban `t252-d4a9-taban` = 634d859e5 (D4a TUR 8 ucu). Yedek dalı `claude/ajan-252-d4a9`. Tasarım notu `docs/devir/2.5.2-DEVAM/d4a9-tasarim.md`.

## 0. ÖZET
- İş 0 YAPILDI (tasarım §1–§4). İş 1 (KG-17 A) YAPILDI — yevmiye / Hesap Planı Mizanı; Cari Mizanı'nın Devir sütunu dosya sınırı dışında → BAŞ MİMAR KARARI GEREKİYOR (öneri yaması + testi kanıtta).
- İş 2 (BULGU-1) YAPILDI — dört yolun ölçümünde yalnız tür değiştirme kilit iletisini veriyordu; düzeltildi.
- İş 3 (S-SUR7-2 = A) tablo + bekçi test YAPILDI; defter yarısının kodu dosya sınırı yüzünden GİRMEDİ → BAŞ MİMAR KARARI GEREKİYOR (öneri yaması + testi kanıtta). YENİ BULGU (YÜKSEK önerisi, tabanda):
  K'den sonra yüklenen K öncesi Kayıt Tarihli ödenmiş Excel kartı devri durduruyor.
- İş 4 (KDV iletisi) YAPILDI. İş 5 (TUR 8 §18 küçük senaryo) YAPILDI — devirli = devirsiz, test olarak kilitlendi.
- TAM TEST BU TURUN HATASINI BULDU (§18): KG-17 net maddesinin KİMLİĞİ okuma sırasına bağlıydı → kapının süzgeçli türetmesi (devir-d4a4-kapi) farklı kimlik görüyordu (tutar aynı).
  Düzeltildi (kimlik = carinin en küçük kimlikli devir satırı), mutant M9 iki TZ'de yakalandı. Tam test düzeltilmiş kodda parça 2 ve 3 YEŞİL; parça 1 yalnız düzeltmeden ÖNCE
  yeşil; parça 4 hiç koşulmadı — 4 ve 1'i DY2 birleşim ağacında koşacak (ana oturum kararı, kapsam daraltma).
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
| `server/lib/general-ledger.mjs` | 1 | journal(): devir satırları (`row.devir === 1`, evrak hariç) cari + kontrol hesabı başına NET tek madde (net > 0 B CH / A 519; < 0 ters; 0 → madde yok; açılış sınıfı); şüpheli payı satırı nete girmez, kaydın "Şüpheli Alacak Devir Açılışı" maddesinin kontrol hesabı alacağı 519 olur. LEDGER_RULE_VERSION artırılmadı (gerekçe tasarım §1 madde 5). Net maddenin kimliği carinin EN KÜÇÜK kimlikli devir satırınınki (süzgeçten / okuma sırasından bağımsız — §18). |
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

### 3a. TARAMA (komşular — ders 10; `grep -rl` ile, tahminle değil)
| değişen öğe | onu kullanan üretim yolları | onu kullanan testler / araçlar | nasıl koşuldu |
|---|---|---|---|
| `general-ledger.mjs` journal() (devir net maddesi) | 23 sunucu dosyası (bank/accounts, doubtful, movements, vouchers; devir/plan, plan-reader, preflight, report; financial-statements; integrity, integrity-scope; ledger-freeze-worker, ledger-opening, ledger-rule-249/*, ledger-snapshots, ledger-vouchers; stock-valuation; routes bank / devir / ledger / report-center / tax) | 39 test dosyası doğrudan içe aktarıyor | ortak katman → TAM `npm test` (§18, dört parça, TAM ağaç) + kâhin defter 187 / 187 + sürücü (§14a) + 100 bin devirsiz eşdeğerlik (§9) |
| `assertTypeFree` sırası (PUT cari) | `routes/accounts.mjs` | `devir-d4a1-modul`, `devir-d4a9-ileti` | tam test + yeni test iki TZ |
| `DEVIR_TARGETS.kdvMahsup.ekran` | iletiler, kurallar, preflight, routes accounts / devir / ledger | `devir-d3-ileti`, `devir-d4a9-kdv-ileti`; araç `devir-d3-mutasyon.mjs`, `kilit-mutasyon-251.mjs` (npm test DIŞI; KDV hedefini / ekran metnini OKUMUYOR — grep boş) | komşu koşusu 67 / 67 iki TZ + tam test |
| `kdvMahsupsuzIletisi` / `tamListe` / "Ayrıntı:" satırı | preflight, report | `devir-d3-ileti`, `devir-d3-uc`, `devir-d4a8-kdv-mahsup`, `devir-d4a9-kdv-ileti`; katalog `devir-d3-ileti-katalog.mjs` | komşu koşusu + tam test |
Kaynak tarayıcılar (ders 58: lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci) beş yeni test dosyası için TAM `npm test` parçalarında koşar (§18).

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
- TAM TEST parça 4 (hiç) ve parça 1 (düzeltilmiş kodda) — DENENMEYEN: DY2 birleşim ağacında koşacak (ana oturum kararı). Parça 4'te general-ledger'ı içe aktaran testler de var →
  KG-17 kimlik düzeltmesinin o parçadaki komşuları bu ajanca koşulmadı.
- KG-17 kimlik düzeltmesinden SONRA yeniden koşulmayanlar (gerekçe §18: yalnız madde kimliği değişti, tutar değişmedi): hız (100 bin), 100 bin kabul sayıları ve devirsiz
  eşdeğerlik, kâhin (cari / defter / sürücü), mutant M1–M8 (değiştirilen satırlar düzeltmeden etkilenmedi; M9 düzeltmeden sonra koşuldu).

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

## 8. 100 BİN — SINIF TABLOSU, KABUL SAYILARI ve HIZ (İş 9; veri `scratchpad/ana-kabul/temiz-100k`, her koşuda taze kopya /dev/shm; ham `docs/kanit/2026-12-04/d4a9-hiz/`)
Ölçüm düzeni: `flock -x -w 3600/5400 olcum.lock` (UTC bekleme 06:18:47 → 06:28:41 = 9 dk 54 sn; İstanbul 06:25:52 → 06:44:06 = 18 dk 14 sn — UTC'nin arkasında sırada; ek ölçüm 07:02:00 →
07:23:03 = 21 dk 3 sn); kilitten sonra 90 sn sönme; her koşudan hemen önce `/proc/loadavg` — dört ana ölçüm ve iki ek ölçümün hepsinde 1 dk yük ≤ 2 → GEÇERLİ (0,23 / 1,14 / 0,26 / 1,17;
ek 0,25 / 1,18). Sıra: UTC eski önce, İstanbul yeni önce, ek ölçüm UTC yeni önce. Akış: taslak sil → devirsiz okumalar → ön izleme (KDV durdurur) → 51 ay mahsup → ön izleme → kuru koşu →
ön izleme → takaslı devir (kancasız) → yeni yıl Mutabakat → yeni yıl okumaları.

### 8a. Kabul sayıları (iki TZ aynı)
| ölçü | eski (taban) | bu tur | kabul |
|---|---|---|---|
| takaslı devir (kancasız) | done | done (UTC + İstanbul + ek) | ✔ |
| yeni yıl Mutabakat | 92 / 92 | 92 / 92 | ✔ yeşil |
| kuru koşu kırmızı değişmez | YOK | YOK | ✔ |
| 120 (Hesap Planı Mizanı 2027) borç / alacak / bakiye | 424.511.977,21 / 258.973.956,34 / 165.538.020,87 | 165.538.020,87 / 0 / 165.538.020,87 | ✔ net (bakiye aynı) |
| 128 | 1.690,70 / 0 | AYNI | ✔ |
| 120 + 128 = borçlu müşteriler toplamı | 165.539.711,57 | 165.539.711,57 | ✔ = ana oturum ölçümü |
| Cari Mizanı 2027 "Borçlular Toplamı" (closingDebtor) | 165.539.711,57 | 165.539.711,57 | ✔ |
| borçlu müşteri sayısı (Cari Mizanı 2027, tür Müşteri, bakiye > 0) | — (UTC koşusunda ölçülmedi) | 1.060 (İstanbul, eski ve yeni) | ✔ = 1.060 |
| 320 borç / alacak / bakiye | 196.961.686,72 / 473.296.441,62 / −276.334.754,90 | 0 / 276.334.754,90 / −276.334.754,90 | ✔ net |
| 336 | 16.025.452,06 / 58.470.625,02 / −42.445.172,96 | 0 / 42.445.172,96 / −42.445.172,96 | ✔ net |
| 519 | 1.040.733.970,81 / 1.079.049.441,97 / −38.315.471,16 | 568.774.566,39 / 607.090.037,55 / −38.315.471,16 | ✔ bakiye aynı |
| 190 | 12.095.185,98 / 0 | AYNI | ✔ |
| Yevmiye 01.01.2027 cari maddeleri (ilk 200 satırda) | 85 satır ("Cari (borç yaz)" / "Cari (alacak yaz)") | 25 satır ("Cari (devir açılışı)") | ✔ |
| KDV durdurma cümlesi 'ne oldu' uzunluğu (49 ay) | 4.775 karakter | 348 karakter | ✔ |
| KDV 'nereye' | Vergi › KDV Mahsup Fişi | Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur | ✔ |
| devirli müşterinin türünü Tedarikçi yapma | 409 `devir-account-type` | 409 `devir-account-type` | ✔ (bu carinin ≤ K Kayıt Tarihli kartı yok — sıra farkını küçük senaryo sınar, §6) |
NOT (100 bin, iki kodda AYNI): ilk ön izleme KDV mahsubu yapılmamış 49 ayla DURDURUYOR (Ekim 2022 – Ekim 2026); 2021-01 … 2022-09 ayları mahsup isteği 409 ile reddediliyor (kilitli /
mahsupsuz önceki ay — 51 ay yazıldı). S-D4A8-2 = B + C sonraki turda bu durumu değiştirecek (önceki yıllar uyarı).

### 8b. Hız (ms; eski → bu tur)
| yol | UTC (eski önce) | İstanbul (yeni önce) | olay döngüsü en çok (UTC / İst; eski → yeni) |
|---|---|---|---|
| DEVİRSİZ Hesap Planı Mizanı 2026 | 2.596 → 2.619 | 3.181 → 2.669 | 2.594 → 2.619 / 3.179 → 2.668 |
| DEVİRSİZ Yevmiye Aralık 2026 | 1.816 → 1.700 | 1.821 → 1.646 | 0 / 0 |
| DEVİRSİZ Cari Mizanı 2026 | 1.488 → 1.334 | 1.501 → 1.423 | 1.485 → 1.331 / 0 → 0 |
| DEVİRSİZ Cari Ekstre (en çok hareketli cari) | 206 → 156 | 193 → 201 | 200 → 155 / 192 → 200 |
| DEVİRSİZ Mutabakat | 14.850 → 15.491 | 18.984 → 18.687 | — |
| ön izleme 1 (KDV durdurur) | 14.511 → 15.152 | 16.669 → 16.063 | 132 → 149 / 133 → 130 |
| ön izleme 2 | 14.638 → 15.863 | 15.843 → 15.905 | 163 → 146 / 136 → 167 |
| kuru koşu | 45.665 → 47.538 | 50.684 → 47.228 | 325 → 312 / 380 → 337 |
| ön izleme 3 | 15.829 → 15.343 | 16.516 → 16.936 | 168 → 194 / 189 → 278 |
| takaslı devir | 45.459 → 46.318 | 46.858 → 50.205 | 316 → 301 / 347 → 357 |
| yeni yıl Mutabakat | 2.383 → 2.949 | 2.632 → 2.803 | 0 / 0 |
| yeni yıl Hesap Planı Mizanı (ilk istek) | 972 → 1.346 | 1.122 → 1.161 | 972 → 1.345 / 1.121 → 1.160 |
| yeni yıl Yevmiye 01.01.2027 | 605 → 652 | 641 → 579 | 0 / 0 |
| yeni yıl Cari Mizanı | 467 → 588 | 505 → 552 | 5 → 585 / 6 → 548 |
| devirli carinin tür değiştirme | 3 → 4 | 3 → 3 | 0 |
EK ÖLÇÜM (ilk UTC koşusunda yeni yıl Hesap Planı Mizanı +374 ms ve Cari Mizanı döngüsü 5 → 585 ms görüldü — ders 53; aynı veri, UTC, YENİ ÖNCE, her turda sunucu yeniden açılıp soğuk, 5 tur;
`hiz9t-*`): Hesap Planı Mizanı soğuk medyan eski 1.146 ↔ yeni 1.183 ms (987–1.322 ↔ 1.020–1.259), sıcak 1.112 ↔ 1.046; Yevmiye 01.01 659 ↔ 628; Cari Mizanı soğuk 456 ↔ 495 (439–594 ↔
471–550; kodu DEĞİŞMEDİ — özet iki kodda aynı `22f8eb9f39bdee9e`); olay döngüsü en çok soğuk turlarda 0–6 ms (iki kod). SONUÇ: ilk koşudaki fark sıra / gürültü — kötüleşme YOK; KG-17
madde sayısını azaltıyor (Yevmiye 01.01 85 → 25 cari satırı), türetme bir Map toplamı (öğe başına sabit iş — ders 47).

## 9. DEVİRSİZ EŞDEĞERLİK (100 bin; değişen her okuma eski ↔ yeni BAYT BAYT — yanıtın süre / zaman alanları ayıklanmış sha256 ilk 16)
| okuma | UTC eski / yeni | İstanbul eski / yeni |
|---|---|---|
| Hesap Planı Mizanı 2026 | 90f4eef994bbba8e / 90f4eef994bbba8e | AYNI / AYNI |
| Yevmiye Aralık 2026 | e0e14bd566730cc4 / e0e14bd566730cc4 | AYNI |
| Cari Mizanı 2026 (1.484 satır) | 585ba9911cb78056 / 585ba9911cb78056 | AYNI |
| Cari Ekstre (97 satır) | b7d4f5a906b556da / b7d4f5a906b556da | AYNI |
| Mutabakat | 05b85993a5fdcb75 / 05b85993a5fdcb75 | AYNI |
Dört koşunun (2 TZ × 2 kod) beşi de aynı özet → devirsiz dosyada KG-17 ve diğer değişiklikler hiçbir okumayı değiştirmiyor ✔. (Yevmiye Aralık 2026 isteği iki kodda da 0 satır döndü — bu
veride Aralık maddesi görünmüyor; DOĞRULANMADI: neden boş. Devirsiz yevmiye türetmesinin asıl eşdeğerlik kanıtı bütün yılın maddelerinden türeyen Hesap Planı Mizanı 2026 + Mutabakat.) Devirli yeni yılda değişen: Hesap Planı Mizanı (08663b662215eb95 → 98b07878b94d9c7f) ve Yevmiye
01.01 (85c67bd6796d1b38 → 954de10bb5cdf911) — KG-17'nin amacı; Cari Mizanı 2027 iki kodda aynı (BM-D4A9-1 kodlanmadı).

## 14. MUTANT TABLOSU (İş 10; kopya /dev/shm/d4a9-mut/kod = bu turun kodu, her mutant iki TZ; ham `docs/kanit/2026-12-04/d4a9-mutasyon/`)
"Yakalandı" = çıkış ≠ 0 ve başarısız > 0; iptal (cancelled) ders 2 gereği BAŞARISIZ sayılır, NEDENİ okundu.
| mutant | kural | dosya | test | UTC | İstanbul | kırmızı nedeni (iletiden) |
|---|---|---|---|---|---|---|
| M1 gruplama yok | KG-17 net madde | general-ledger.mjs | devir-d4a9-kg17 | 2 / 5 başarısız | 2 / 5 | "yeni yıl Hesap Planı Mizanı: 120 / 320 / 336 cari başına net …", "devir gününün Yevmiye Defteri: cari başına TEK madde …" |
| M2 net işareti yok (alacak da +) | KG-17 yön | general-ledger.mjs | devir-d4a9-kg17 | 5 iptal (0 başarısız) | 5 iptal | kurulum düştü: devrin KENDİ denetimi kuru koşuda "Devir Denetimi Tutmadı" — "120 … (cari): beklenen borç yönünde 400,00 TL, bulunan borç yönünde 1.600,00 TL; … beklenen alacak yönünde 200,00 TL, bulunan borç yönünde 800,00 TL (ve 7 fark daha)" |
| M3 şüpheli 519'a çevrilmez | KG-17 şüpheli | general-ledger.mjs | devir-d4a9-kg17 | 5 iptal | 5 iptal | aynı denetim: "120 … beklenen borç 400,00, bulunan alacak 200,00; 519 … beklenen alacak 50.000,00, bulunan alacak 49.400,00; Mutabakat Testi'nde 120 (alt defter ↔ Ana Defter) beklenen 2.700,00, bulunan 2.100,00" |
| M4 eski sıra (kilit önce) | BULGU-1 | routes/accounts.mjs | devir-d4a9-ileti | 1 / 4 | 1 / 4 | "devirli dosyada tür değiştirme: 'Devirli Carinin Türü Değiştirilemez' (kilit iletisi DEĞİL)" |
| M5 kısaltma yok (sınır 1000) | KDV uzun liste | devir/preflight.mjs | devir-d4a9-kdv-ileti | 4 / 7 | 4 / 7 | "4 ay: ilk üç ay + 've 1 ay daha' …", "49 ay … kısa cümle …" |
| M6 rapor ayrıntısı yok | Devir Raporu "Ayrıntı:" | devir/report.mjs | devir-d4a9-kdv-ileti | 1 / 7 | 1 / 7 | "Devir Raporu: uzun listede 'Ayrıntı' satırı tam listeyle …" |
| M7 eski yer | KDV gidilecek yer | devir/iletiler.mjs | devir-d4a9-kdv-ileti | 5 / 7 | 5 / 7 | "gidilecek yer: Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur …", "1 ay" |
| M8 Excel açılışı Kayıt Tarihi'nde (yarım A) | S-SUR7-2 bekçisi | lib/accounts.mjs | devir-d4a9-sur7 | 1 / 3 | 1 / 3 | "Tahsilat raporları YÜKLEME GÜNÜNDE (A — değişmez): … Aralık 4.000,00, Haziran yok" |
| M9 net madde kimliği ilk okunan satırdan (= kimlik düzeltmesinden ÖNCEKİ kod; ayrı kopya /dev/shm/d4a9-m9, silindi) | KG-17 kimliği süzgeçten bağımsız | general-ledger.mjs | devir-d4a4-kapi (mevcut komşu) | 1 / 2 | 1 / 2 | "yalnız cariler: account:devir-2026-cari-account-…-alacak-toplami süzgeçsizde yok" (İstanbul'da `…-kalem-line:…` — okuma sırası TZ'ye göre de değişiyor) |
Sonuç: 9 / 9 yakalandı, iki TZ (M9 tam test parça 2'de bulunan hatanın kendisi — §18). M2 / M3'ün dişi KG-17 testinin kendi denetimi DEĞİL, devrin değişmez denetimi (kurulum aşamasında) — test yeşil yola ancak devir tutarsa
giriyor; yine de M2 / M3 bozulmuş KG-17'yle devir uygulanamıyor (program bozuk defteri yeni yıla yazmıyor). Sayı doğrulaması (M1) testin kendi denetiminden.

## 14a. KÂHİN (İş 8; kâhin DEĞİŞMEDİ, model dosyaları okunmadı; ham `docs/kanit/2026-12-04/d4a9-kahin/`)
Taban = TUR 8'in 'yeni' koşusu (ürün kodu = t252-d4a9-taban'ın server/ + test/bagimsiz'i). Komutlar CI adımlarıyla aynı (`betik-kahin9.sh.txt`); karşılaştırma `betik-cmp-kahin9.py.txt` +
`betik-cmp-kahin9-ek.py.txt` (sıralı konsol, ozet.json yaprak farkı).
| koşu | taban (TUR 8) | bu tur | fark |
|---|---|---|---|
| `npm run test:kahin-cari` UTC | 29.333 / 29.333 | 29.333 / 29.333 GEÇTİ | konsol yalnız kanıt adı satırı |
| `npm run test:kahin-cari` İstanbul | 29.333 / 29.333 | 29.333 / 29.333 GEÇTİ | aynı |
| `npm run test:kahin-defter` UTC / İstanbul | 187 / 187 | 187 / 187 GEÇTİ (0 fark, 0 yakalanmayan mutasyon) | aynı |
| muhasebe sürücüsü (iki TZ tek koşu) | 19.310 / 19.924 · 170 başarısız · 444 atlanan | 19.310 / 19.924 · 170 başarısız · 444 atlanan (çıkış 1 — taban gibi) | `ozet.say` BİREBİR (AYNI 18.836 · U 474 · P 24 · K 90 · R 24 · SINIFLANMADI 8 · ÖLÇÜLEMEDİ 422 · SUSMA 22) |
Sürücünün 171 fark.json'undan (her TZ) 169'u bayt bayt aynı; 2'si (`s04-gider-yansitma-stopaj-devir`, `s130-kd-esmm-defter-turu-devir` — iki TZ) yalnız KDV durdurma iletisinin İş 4 metni:
`git/ekran` "Vergi › KDV Mahsup Fişi" → "Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur" ve 'ne yapmalı' cümlesi (BEKLENEN). Konsol sıralı karşılaştırmada fark: bu iki ileti + ölçüm satırı.
MUHASEBE SÜRÜCÜSÜ RED / ÖLÇÜLEMEDİ: yeni red YOK, ÖLÇÜLEMEDİ 422 = taban (yeni ölçülemeyen YOK). ozet.json'un `sonuclar[*].olcum` alanları (istek sayısı ±1–18, en ağır istekler, olay döngüsü)
farklı: sürücü 07:01–07:17 UTC'de 1 dk yük 4–7 iken koştu (başka ajanların yükü) — bütün istekler 2–6 kat yavaş (POST invoices toplam 8.770 → 51.973 ms, GET ledger 11.509 → 28.055 ms);
istek sayısı farkı iş durumu yoklaması (taban da TZ'ler arasında 4.630 / 4.629 gibi oynuyor). Hız kanıtı bu değil, §8 (kilitli, yük ≤ 2).
DİKKAT: sürücünün iki devir senaryosu ön denetimde (KDV) durduğu için sürücü KG-17'nin yeni yıl yevmiyesini GÖRMÜYOR — KG-17'nin bağımsız kanıtı yalnız elle yazılmış küçük senaryo
(test, §4) + 100 bin (Mutabakat 92 / 92, §8). Devir kâhininin (D0) KG-17 beklentisi bu turda koşulmadı → kâhinin sonraki bakımına (§16).

## 18. TAM `npm test` (İş 11; TAM ağaç — seyrek değil, UTC, `--test-concurrency=1`, 788 dosya / 4 parça × 197; ham `docs/kanit/2026-12-04/d4a9-tam/`)
İLK KOŞU (ürün kodu 1efc3759a'daki hâl = KG-17 kimlik düzeltmesinden ÖNCE):
| parça | başla → bitiş (UTC) | süre | sonuç | kırmızı |
|---|---|---|---|---|
| 1 | 07:49 → 08:11 | 1.348 sn | 1.860 / 1.860 GEÇTİ | — |
| 2 | 08:11 → 08:34 | 1.360 sn | 1.572 / 1.573 — fail 1, cancelled 0 | `test/devir-d4a4-kapi.test.mjs` "her süzgeçte …": `yalnız cariler: account:devir-2026-cari-account-…-alacak-toplami süzgeçsizde yok` |
KIRMIZININ NEDENİ (okundu — teşhis çıktısı `d4a9-kimlik/kapi-teshis-duzeltme-oncesi.txt`): KG-17'nin cari başına net maddesinin KİMLİĞİ carinin İLK okunan devir satırından alınıyordu; kapının süzgeçli
türetmesi (Ana Defter'in dokunulan varlıklar yolu, D4a TUR 4) satırları farklı sırayla okuyor → aynı cari için süzgeçsizde `…-borc-toplami`, süzgeçlide `…-alacak-toplami` kimliği; TUTAR ve
satırlar AYNI (ör. B 519 4.667,00 / A 120). BU TURUN HATASI (KG-17 kodu) — komşu koşusu (§3) kapı testini içermiyordu; TARAMA tablosu (§3a) general-ledger'ı içe aktaran 39 testi
yalnız tam teste bırakmıştı. DÜZELTME (`server/lib/general-ledger.mjs`, 1 satır + yorum): kimlik = carinin devir satırlarının EN KÜÇÜK kimliği (okuma sırasından ve süzgeçten bağımsız).
Düzeltmeden sonra kapı + beş yeni test 22 / 22 · 22 / 22 (iki TZ; `d4a9-kimlik/`). Dişi: düzeltmeden önceki kod = mutant M9 (§14; tam test parça 2 kırmızısı + M9 koşusu).
Etkisi olmayanlar (gerekçe): hız ölçümü (madde başına bir dize karşılaştırması), kâhin (kimlik karşılaştırmıyor; sürücünün iki devir senaryosu KDV ön denetiminde duruyor), 100 bin kabul
sayıları (tutarlar aynı) — bunlar YENİDEN KOŞULMADI (DENENMEYEN §15'e eklendi).
YENİDEN KOŞU (düzeltilmiş kod — ürün kodu 7ec22826a'dan beri aynı; `betik-tam9b.sh.txt`; adlar `d4a9-tamb-p<k>`; sonuçlar ham çıktının `# tests / pass / fail / cancelled` satırlarından):
| parça | başla → bitiş (UTC, duvar) | test süresi (kanıt kaydı) | sonuç | kırmızı |
|---|---|---|---|---|
| 2 | 08:36:41 → 09:46:19 | 1.459 sn | 1.573 / 1.573 GEÇTİ — fail 0, cancelled 0, skipped 0, todo 0 | — (ilk koşunun kırmızısı devir-d4a4-kapi YEŞİL) |
| 3 | 09:46:19 → 10:18:46 | 1.406 sn | 1.929 / 1.929 GEÇTİ — fail 0, cancelled 0, skipped 0, todo 0 | — |
| 4 | — | — | DENENMEYEN — DY2 birleşim ağacında koşacak (ana oturum kararı) | — |
| 1 | — | — | DENENMEYEN (düzeltilmiş kodda) — DY2 birleşim ağacında koşacak (ana oturum kararı); düzeltmeden ÖNCEKİ kodda 1.860 / 1.860 | — |
NOT (30 dk kuralı): parça 2'nin duvar süresi ~70 dk — test süresi 1.459 sn (~24 dk); kalanı başka ajanın hız ölçümünün tuttuğu ölçüm kilidinde bekleme (yuk-kilit.sh, flock -x bekleyen
yazar) ve yük altında koşu (başlangıçta yük 2,45; ilk koşunun parça 2'si yük 7–9'da). İlk koşunun parçaları da 30 dk sınırının altında (1.348 / 1.360 sn).
Parça 4 + 1 için hazırlanan bekleme (yük 4,49 > 4 → tek seferlik bekleme) ana oturumun bildirimiyle durduruldu; hiçbir test başlamadı (`kosu-tamb-41.txt` yalnız bekleme satırı).

## 21. ANA OTURUMUN YENİDEN KOŞACAĞI KOMUTLAR
Betiklerin hepsi kanıtta `betik-*.txt` olarak duruyor; içlerindeki `W` / `R` / `YENI` = bu ajanın ağacı, `ESKI` = `/dev/shm/d4a9-eski/kod` (silindi — `git worktree add --detach <yer> t252-d4a9-taban`
ya da `git archive t252-d4a9-taban | tar -x` ile yeniden kurulur, ders 23) — ana oturum kendi yollarını verir. Her koşu `HUKUK_LICENSE_URL=http://127.0.0.1:9` ile (ders 30).
1. Beş yeni test, iki TZ (yeni kodda yeşil; eski kopyada §3'teki kırmızılar BEKLENEN NEDENLE):
   `for tz in UTC Europe/Istanbul; do TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 node tools/kanit.mjs kos d4a9-yeni-$(echo $tz | tr / -) -- node --test --test-concurrency=1 test/devir-d4a9-kg17.test.mjs test/devir-d4a9-ileti.test.mjs test/devir-d4a9-sur7.test.mjs test/devir-d4a9-kdv-ileti.test.mjs test/devir-d4a9-kdv-devreden.test.mjs; done`
   Komşular (İş 4): aynı komutla `devir-d4a8-kdv-mahsup`, `devir-d3-plan`, `devir-d3-ileti`, `devir-d3-ileti-tum`, `devir-d3-uc`, `devir-d3-uzman` (67 / 67 bekleniyor).
2. Kâhin (CI adımlarıyla aynı): `bash d4a9-kahin/betik-kahin9.sh.txt cari@UTC cari@Europe/Istanbul defter@UTC defter@Europe/Istanbul surucu@UTC`; karşılaştırma
   `python3 -I d4a9-kahin/betik-cmp-kahin9.py.txt` (+ `-ek`). Ya da doğrudan `npm run test:kahin-cari` / `npm run test:kahin-defter` (cari 29.333 / 29.333, defter 187 / 187).
3. Hız (100 bin; ölçüm kilidiyle, ders 52): `flock -x -w 3600 <scratchpad>/olcum.lock bash d4a9-hiz/betik-hiz9.sh.txt UTC eski-once` ve `... Europe/Istanbul yeni-once`;
   ek ölçüm `... betik-hiz9t.sh.txt UTC yeni-once`; okuma `python3 -I d4a9-hiz/betik-hizoku.py.txt`. Veri `scratchpad/ana-kabul/temiz-100k` (her koşuda taze /dev/shm kopyası).
4. Mutasyon: kopya `/dev/shm/<ad>/kod` = bu turun kodu (cp), `python3 -I d4a9-mutasyon/betik-mutasyon.py.txt <çıktı klasörü>` (8 mutant × iki TZ; hepsi yakalanmalı — M2 / M3 kuru koşu 'Devir Denetimi Tutmadı' ile).
5. Tam `npm test` (dört parça, UTC, `--test-concurrency=1`, TAM ağaç): `bash d4a9-tam/betik-tam9.sh.txt 1 2 3 4` (liste `d4a9-tam/tam-liste.txt`, 788 dosya, parça başına 197).
6. Kuru birleşim (§19): `git fetch origin claude/epic-thompson-w0lc2l` sonra her hedef için `git merge-tree --write-tree HEAD <hedef>`.

## 19. KURU BİRLEŞİM (bitişte, `git merge-tree --write-tree HEAD <hedef>`; HEAD a53393fd3 — ürün kodu son hâli)
| hedef | uç | çıkış | ağaç | çakışma |
|---|---|---|---|---|
| `claude/epic-thompson-w0lc2l` (`git fetch` → FETCH_HEAD) | 0bac24b4c | 0 | 40dd94acfc45… | YOK |
| `t252-bkt3-sinama1` (BKT-3 — `routes/accounts.mjs` aynı dosya) | 73e58fec0 | 0 | 07054f5f441e… | YOK |
| `t252-se2-sinama1` (KC-35 + SE2) | 04cd95816 | 0 | 44bf0e533a9f… | YOK |
| `t252-c6on-uc` (Ç6-ÖN) | 575ebee66 | 0 | 3df046d198ca… | YOK |
(Önceki kuru birleşim HEAD 2e25ff905'te — kimlik düzeltmesinden önce — dördü de çakışmasızdı; FETCH_HEAD o an ad38775fb idi.) Birleşmiş ağaçlar SINANMADI (yalnız çakışma denetimi).

## 20. COMMIT LİSTESİ / DAL UCU / YEDEK DALI
`git log --oneline t252-d4a9-taban..HEAD` (taban 634d859e5) — ürün kodu commit'leri: 975e2733e (İş 1 KG-17), b6be5e1ba (İş 2 BULGU-1), 90eaa8440 (İş 3 tablo + bekçi),
18aeba5cd (İş 4 KDV iletisi), 2fbaa2e03 (İş 5), 002794783 (İş 7 tasarım), 7ec22826a (KG-17 kimlik düzeltmesi); kalanı 'Kanıt:' ve rapor commit'leri. Dal ucu ve yedek dalı
(`claude/ajan-252-d4a9`) bu raporun son commit'i — `git ls-remote origin claude/ajan-252-d4a9` sonucu ajanın son iletisinde (rapor commit'inden sonra okunur).
