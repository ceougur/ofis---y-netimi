ANA YANIT HAZIR: 05739bead (07:36 UTC) — madde 1 (Y-1) + V0 / V1 / V2 / V3 / V4 kabulü + eski kod kırmızısı + mutantlar a, b, b2, c, d, d2 (yedek dalı claude/ajan-253-p2c)

# P2c raporu — 2.5.2 ile devredilmiş dosyada açılış artığının sınırı + devir iletisi netliği (2.5.3; TASLAK)

SÜREN KOŞU: p2c-alan-UTC (devir-p2b-kdv-k2-253, devir-p2-kdv-yil-siniri-253, birlesik-d-kdv-olgu-252 — yeni kod, UTC), başladı 07:37 UTC, kanıt docs/kanit/2026-12-13/p2c/p2c-alan-UTC.*

## 1. Değişen gözlenebilir davranış (önce → sonra)
2.5.2 ile devredilmiş yeni yıl dosyası (S-KDVB-1 yolu; 2.5.2'nin Ocak 2027 mahsubu Aralık 2026'nın 60 TL azalışını taşımış, İ −60 / ödenecek 100):
| Kip (önceki yıl 191 hücresi) | KDV Mahsup Fişi listesi Ocak 2027 | KDV Özeti Ocak Ödenecek | Geri Al → ön izleme İ / ödenecek | yeniden mahsup | mizan 191 / 360 |
|---|---|---|---|---|---|
| V0 (yok) | Etkin → Etkin | 100 → 100 | −60 / 100 → aynı | 100 → 100 | 0 / −340 → aynı |
| V1 (2025-12 +10, mahsupsuz) | Mahsuptan Sonra Değişti → **Etkin** | 100 → 100 (fişten) | −50 / 90 → **−60 / 100** | 90 → **100** | sonra 0 / −330 → **+10 / −340** |
| V2 (2025-12 +80, mahsupsuz) | Mahsuptan Sonra Değişti → **Etkin** | 100 → 100 | 0 / 40 → **−60 / 100** | 40 → **100** | sonra +20 / −280 → **+80 / −340** |
| V3 (2.5.2'nin yıl aşan S4 çiftleri) | Etkin → Etkin | 100 → 100 | −60 / 100 → aynı | 100 → 100 | 0 / −420 → aynı |
- KDV Özeti (Ocak 2027, Geri Al'dan sonra): 'Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)' V1'de 50,00 → **60,00** (Ödenecek 100 değişmedi).
- Yıl Sonu Devri ön izlemesi (ikinci devir, K 31.12.2027, bugün 05.02.2028), V1: 'Mahsuptan Sonra Değişen KDV Ayı Var' (DURDURUR; "Ocak 2027 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: İndirilecek KDV -60,00 TL iken -50,00 TL oldu (10,00 TL arttı).") → **durdurmaz** (KDV nedeni yok).

## 2. Madde 1 — ÇEKİRDEK (Y-1): seçilen ölçü ve gerekçe (dar kontrolün önerisinden AYRILDIM)
Ölçü (server/lib/vat-carry.mjs vatOpeningResidue — TEK işlev; bütün okuyucular bunu çağırır): açılışın dönem etiketli 191 hücreleri dönem sırasıyla okunur; eksi hücre bekleyen
azalıştır; artı hücre önce bekleyen azalışı karşılar (S4 çiftinin ikinci yarısı — yıl içi ya da yıl aşan); karşılayacak azalış kalmayan artı kısım, dönemi açılışın yılından en az iki
yıl önceyse (önceki yılların mahsupsuz ayı — S-D4A8-2 = B'nin bilinen farkı) SAYILMAZ; devredilen yılda (açılış yılı − 1) önceki gibi nete girer (2.5.2'nin devri o yılın mahsupsuz ayında
durduğu için o yılın bütün ayları mahsupluydu). Kalan net eksi = artık; eksi hücrelere en yeniden başlayarak dağıtılır (önceki gibi).
Gerekçe: dar kontrolün önerisi (fişin SAKLI taşıması = fişteki İ − ayın BUGÜNKÜ İ'si) ayın kendi İ'si mahsuptan sonra değişince yanlış: V4'te (Ocak alışı 100 + 20 Ocak mahsubundan
ÖNCE, mahsuptan SONRA iptal) ölçü −40 olur, Ocak fişi artığın tamamını düşmüş sayılır ve Ocak'ın 20 TL azalışı Şubat'a TAŞINMAZ (S4 = A'ya aykırı; bugünkü P2b kodu doğru taşıyor —
gerileme olurdu). Ayrıca Geri Al'dan sonra 'ilk fiş' etkin değildir (yalnız etkin fişe bakan uygulama V0–V3'te yeniden mahsubu 40 yapar — mutant c). Seçilen ölçü fişe ve ayın bugünkü
İ'sine bakmaz, yalnız devrin yazdığı (değişmeyen) açılış hücrelerine bakar.
BİLİNEN SINIR (önceden de vardı): önceki yılın mahsupsuz ayı NET EKSİ (yalnız alıştan iade) ve ondan sonra onu karşılayacak artı hücre yoksa o eksi de artığa girer (P2b'de de böyle).

## 3. Değişen dosyalar
- server/lib/vat-carry.mjs (vatOpeningResidue)
- test/devir-p2c-kdv-acilis-253.test.mjs (yeni), test/fixtures/p2c-v252/ (V1–V4 fikstürleri + üretici uret.mjs.txt — v2.5.2'nin GERÇEK koduyla, API'den)

## 4. Testler — eski kodda kırmızı nedeni, yeni kodda yeşil (iki TZ)
- Yeni kod (a6f766834 + test 05739bead içeriği): p2c-yeni-UTC GEÇTİ 13/13; p2c-yeni-Europe-Istanbul GEÇTİ 13/13.
- Eski kod (t253-p2b, ayrı kopya /root/destek-ortam/p2c/eski-p2b; yalnız yeni test + fikstür girdi): p2c-eski-UTC ve -Europe-Istanbul BAŞARISIZ 8/13 (5 kırmızı):
  - V1, V2: Ocak 2027 `stale` true (beklenen false) — 'Mahsuptan Sonra Değişti' (beklenen neden).
  - V1 ikinci devir: durdurur [['kdv-mahsup-sonrasi-degisti', "Ocak 2027 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: İndirilecek KDV -60,00 TL iken -50,00 TL oldu (10,00 TL arttı)."]] (beklenen []).
  - saf: 'iki önceki yıl mahsupsuz alış' artık −3500 (beklenen −6000); 'önceki yılın S4 çiftinden sonra mahsupsuz ay' −3000 (beklenen −6000).
  - Eski kodda YEŞİL kalanlar (bilerek): V0, V3, V4 ve saf yıl içi / yıl aşan çift, eksi önceki yıl, sınır — bunlar a dışındaki yanlış yolları ayırt eder (DERS 59 TABLOSU).

## 5. Mutant tablosu (mutant · öldüren test · ileti) — /root/destek-ortam/p2c/mut ağacında, UTC; kanıt docs/kanit/2026-12-13/p2c/p2c-mutant-*.txt
| Mutant | Öldüren testler | İleti |
|---|---|---|
| a — bütün dönem hücrelerini netleştir (P2b kodu) | V1, V2, V1 ikinci devir, saf 3 ve 4 | stale true; ikinci devir 'kdv-mahsup-sonrasi-degisti'; −3500 / −3000 |
| b — yalnız K yılının hücreleri | V3, saf 2 (yıl aşan çift), saf 5 | V3 Ocak stale; [] beklenirken artık |
| b2 — önceki yılların bütün artı hücrelerini at (eşleştirmesiz) | V3, saf 4 | V3 Şubat'a 10 taşınır / artık −7000 |
| c — fişin saklı taşıması (fişteki İ − ayın bugünkü İ'si; açılışın eksi hücreleri üst sınır; yalnız etkin fiş) | V0, V1, V2, V3 (Geri Al'dan sonra fiş yok → yeniden mahsup 40), V4 (Şubat İ 0 ≠ −20), saf 1, 2, 4, 6 | ön izleme ödenecek 40; Şubat taşınan 0 |
| d — yalnız devir ön denetimi eski toplamı okur (plan-reader) | V1 ikinci devir | 'kdv-mahsup-sonrasi-degisti' |
| d2 — yalnız KDV Özeti zinciri eski toplamı okur (tax.mjs vatView owed) | V1, V2 (Geri Al'dan sonra KDV Özeti 'Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)' 50,00 / yok) | ilk koşuda YAŞADI → test güçlendirildi (05739bead), ikinci koşuda öldü |
Not: a, b, b2, c, d mutantları d2'den önceki test sürümüyle koşuldu (güçlendirme yalnız bir assert ekledi; o mutantlar zaten kırmızıydı).
