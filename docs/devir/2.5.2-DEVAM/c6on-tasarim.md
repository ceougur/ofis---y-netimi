# Ç6-ÖN — tasarım notu ve NASIL BOZULUR (koddan ÖNCE yazıldı; 2.5.2, iş listesi A madde 18)

Taban: `t252-c6on-taban` = 04cd95816. Yedek dalı `claude/ajan-252-c6on`. İki iş: (A) muhasebe sürücüsünün mali tablo eşlemesi (Gelir Tablosu, Bilanço,
dönem sonu değerlemesi ↔ muhasebe kâhini), (B) Gelir Tablosu BULGU-1 (kilit fişin yılının başından önceye geri çekilince fişi içeren Gelir Tablosu'nda
'Kural Değişikliği Farkı' nedeni yok). Kâhinin beklentisine dokunulmaz (ders 40); program kodunda yalnız `server/lib/financial-statements.mjs` (BULGU-1).

## 1. BULGU-1 — kodda yeri ve en küçük düzeltme (bugünkü kodda yeniden bulundu)
- `incomeStatementOf` (server/lib/financial-statements.mjs): KALAN (`correction`) yalnız `if (cover && cover >= start)` dalında kurulur. Kilit fişin yılının
  başından önceye geri çekilince kapsam (cover) < dönem başı (start) → `else` dalı: `ruleDiff = null`, `correction = null` → `ruleFacts([], null)` → neden yok.
- `balanceSheetOf` aynı veride kapsam dolu olduğu için `postedCorrectionsAt` + `ruleDiffRemainder` ile KALAN'ı yazar (Bilanço KALAN ile).
- §11.2 (tasarım, AYNEN): "Gelir Tablosu: fiş [a, b] İÇİNDEYSE (a ≤ fiş günü ≤ b; aynı mali yıl) aynı KALAN (yalnız 6 / 7 ve 153 satırları — tablonun okuduğu
  hesaplar) → 0 ise neden düşer + bilgi satırı; dönemin DIŞINDAYSA … neden AYNEN … Fiş YOKSA (ya da t fişten önce) davranış AYNEN".
- DÜZELTME: `else` dalında YALNIZ `cover` dolu VE `postedCorrectionsAt(store, to).active` içinde `date >= from` olan fiş varken: güncel türetme BİR kez
  (`ledger.build()`), dönemin maddeleri aynı `live` ile (`ledger.book({ from: start, to, live })` — ikinci türetme yok), KALAN = `ruleDiffRemainder({ diff:
  fullRuleDiff(frozenPartOf(frozenSums(store, { from: "", through: cover })), [], live, cover), posted, subledger, lock, cover, accounts: 6 / 7 ve 153 })` —
  Bilanço'nun ve Yönetim'in AYNI tanımı (ikinci formül yok); `ruleDiff = null` kalır (dönemin kilitli kısmı yok → ham fark boş). Sonuç `ruleFacts([], correction)`:
  KALAN ≠ 0 → neden KALAN tutarla (açıklama "… kapanmamış kısmı"); KALAN = 0 → `ruleFacts`ın BUGÜNKÜ kuralıyla (ham satır boşken) neden de bilgi de yok
  (bkz. §3 BAŞ MİMAR); `exact: false` (alt defter farkı) → ham satır boş → neden yok (uç; bkz. §3).
- Fişsiz şirket, kilitsiz şirket, fiş dönemin dışında, kapsam ≥ dönem başı: kod yolu DEĞİŞMEZ (yanıt bayt bayt aynı — eşdeğerlik testi).
- Tablo TUTARLARI değişmez (yalnız `kesinDegil` / `bilgi`); `incomeStatement` (saf işlev — devir planı ve Bilanço'nun yıl çağrıları bunu çağırır) DEĞİŞMEZ.

## 2. NASIL BOZULUR (testler buradan)
| # | Bozulma | Nasıl yakalanır |
|---|---|---|
| NB-1 | Kilit yeri × fiş yeri × dönem: kilit fişin yılının başından önce (31.12.2025) / fişin düzelttiği gün (30.06.2026) / kaldırılmış; fiş [a, b] içinde / dışında; tablo dönemi kilitli eski yıl (2025), fişten önceki dönem (01.01–30.06.2026), fişi içeren dönem (2026, 01.07–20.10.2026) | BULGU-1 testi her hücreyi ayrı kopyada okur; içinde → neden KALAN ile (Bilanço'nunla aynı 6 / 7 hesapları), dışında → taban yanıtı BAYT BAYT |
| NB-2 | KALAN = 0 / ≠ 0 | ≠ 0: kilit geri çekilince fişin satırı fazla; = 0: 2.5.1'de ikinci fiş (fazlanın tersi) yazılır → iki etkin fiş, KALAN 0 |
| NB-3 | Tek ve iki etkin fiş; ters kaydedilmiş fiş | iki fiş hücresi; ters kaydedilen fişte (2.5.1'de Ters Kaydet) `active` boş → davranış AYNEN (neden yok) |
| NB-4 | Dört sınıf (kasa, pos, stok, elle borç-alacak) | her sınıf kendi v2.4.9 fikstüründe (`test/fixtures/c6h-v249`), dar kontrol tablosunun tutarları |
| NB-5 | İki saat dilimi; ay / yıl sonu günleri (ders 13) | testler TZ=UTC ve TZ=Europe/Istanbul; sahte sabit saat (fikstürün 20.10.2026'sı); dönem uçları 31.12 / 01.01 / 30.06 / 01.07 |
| NB-6 | 2.5.1'in gerçek koduyla üretilmiş veri | veri v2.5.1 etiketinin ayrı kopyasıyla (bootVersion) API'den üretilir; etiket yoksa test BAŞARISIZ olur (atlanmaz) |
| NB-7 | Yeni kodda durum kurulamaz (S-KLDK-1 reddi) | yeni kodla aynı geri almayı dene → 409 `rule-diff-correction-active` (yanıt kodu + gövde rapora) |
| NB-8 | Koşul eski hâline döner / KALAN yerine ham fark / fişin dönem içi süzgeci kalkar | mutantlar M1–M3 (geçici; kanıtta) yeni testte KIRMIZI |
| NB-9 | Düzeltme fişsiz ya da başka durumlarda yanıtı değiştirir | eşdeğerlik: c6h-v249 bütün sınıflar × kilitli / kilitsiz × GT ve Bilanço uçları — taban kodla yeni kod AYNI süreçte değil, AYRI kopyada (eski kopya) yanıt dökümü bayt bayt |
| NB-10 | Kilit kaldırılmış + etkin fiş (2.5.1 verisi; komşu) | ölçülür; §11.2 açıkça kapsamıyorsa KODLANMAZ → KULLANICIYA SORULMALI |
| NB-11 | Sürücü: kâhin kalemi yanlış program alanına eşlenir (ör. BSK ↔ netSatislar) | sürücü mutantı S1: bir GT ara toplamı yanlış anahtara → ilgili senaryolarda fark KIRMIZI (SINIFLANMADI) |
| NB-12 | Sürücü: işaret ters (aktif / pasif, gelir / gider) | sürücü mutantı S2: bir Bilanço kaleminin işareti ters → KIRMIZI |
| NB-13 | Sürücü: Kesin Değil kodu / bilgi satırı karşılaştırılmaz, fark sessizce kaybolur | sürücü mutantı S3: Kesin Değil karşılaştırması atlanır → KIRMIZI olmalı (kodların listesi satır satır karşılaştırılır; eşlenemeyen kod SINIFLANMADI, sessiz geçmez) |
| NB-14 | Sürücü: tahmini SMM alanı atlanır | sürücü mutantı S4 → KIRMIZI |
| NB-15 | Sürücünün yeni karşılaştırması var olan hesap bakiyesi karşılaştırmasını değiştirir (gerileme) | yeni satırlar AYRI alan adlarıyla (`gt:` / `bil:` / `deg:` öneki) eklenir; taban ↔ yeni fark dökümünde öneksiz satırlar BİREBİR (araç: gerileme karşılaştırması), program.json'un eski alanları BİREBİR (yeni alan ayrı adla) |
| NB-16 | Kalem farkı zaten sınıflanmış hesap farkından türüyorsa iki kez ve yanlış sınıfla sayılır | kalem farkı, aynı raporun hesap düzeyi farklarından TÜREV ise o farkların sınıfıyla ('türev: hesap X') yazılır; türev olmayan kalem farkı ayrıca sınıflanır |
| NB-17 | Program alanı yok / iki okumalı | 'program özelliği yok — <paket>' (U) ya da 'ÖLÇÜLEMEDİ' + neden; tahminle eşleme yok — iki okumalıysa BAŞ MİMAR KARARI GEREKİYOR |

## 3. Kararların söylemediği / iki okumalı yerler (koddan ÖNCE)
- KALAN = 0 ve ham satır boş (BULGU-1'in KALAN = 0 hücresi: kilit dönem başından önce, iki fiş): `ruleFacts` bugün (tur 4, dar kontrol kapandı; test c6h-kural-farki-fis
  "GT 2026'da ham neden yoksa bilgi satırı da yok") ham neden yokken bilgi satırı YAZMIYOR. Görev metni "KALAN = 0'da neden düşer + bilgi satırı" diyor. İki okuma:
  (a) bugünkü tek işlev kuralı (neden yoksa bilgi yok — Gelir Tablosu'nun kilitli kısmı yokken kural farkı yoktu); (b) fiş dönemin içindeyse ham neden olmasa da bilgi satırı.
  SEÇİM: (a) — tek işlev (`ruleFacts`) değişmez, Bilanço ve öbür Gelir Tablosu yolları bayt bayt aynı kalır; (b) istenirse `ruleFacts`'e dokunur (fişsiz şirket etkilenmez ama
  kilitli dönemi olmayan Gelir Tablosu'nun yanıtı değişir). → raporda BAŞ MİMAR KARARI GEREKİYOR (görünüm; para kuralı değil).
- Kilit kaldırılmış + etkin fiş: Yönetim'in planı kilitsizken fiş önermiyor (`rule-diff-no-lock`); KALAN'ın tanımı "Yönetim'in planıyla AYNI" olduğundan kilitsiz durumda
  tanımsız → KODLANMAZ, ölçülür → KULLANICIYA SORULMALI.
- Alt defter farkı (`exact: false`) + kilit dönem başından önce: ham satır boş olduğu için neden yazılmaz (bugünkü "ham fark" kuralının Gelir Tablosu'ndaki karşılığı boş).
  Kurgusu bu turda kurulmadı → DENENMEYEN / uç.
