ANA YANIT HAZIR: 05739bead (07:36 UTC) — madde 1 (Y-1) + V0 / V1 / V2 / V3 / V4 kabulü + eski kod kırmızısı + mutantlar a, b, b2, c, d, d2 (yedek dalı claude/ajan-253-p2c)
TAMAM: madde 2 ve 3 4abd74c43; kanıt b384beb44; rapor bu commit.

# P2c raporu — 2.5.2 ile devredilmiş dosyada açılış artığının sınırı + devir iletisi netliği (2.5.3)

SÜREN KOŞU: yok (bütün koşular bitti; ham çıktılar docs/kanit/2026-12-13/p2c/).

## 1. Değişen gözlenebilir davranış (önce → sonra)
2.5.2 ile devredilmiş yeni yıl dosyası (S-KDVB-1 yolu; 2.5.2'nin Ocak 2027 mahsubu Aralık 2026'nın 60 TL azalışını taşımış, İ −60 / ödenecek 100):
| Kip (önceki yıl 191 hücresi) | KDV Mahsup Fişi listesi Ocak 2027 | KDV Özeti Ocak Ödenecek | Geri Al → ön izleme İ / ödenecek | yeniden mahsup | mizan 191 / 360 |
|---|---|---|---|---|---|
| V0 (yok) | Etkin → Etkin | 100 → 100 | −60 / 100 → aynı | 100 → 100 | 0 / −340 → aynı |
| V1 (2025-12 +10, mahsupsuz) | Mahsuptan Sonra Değişti → **Etkin** | 100 → 100 (fişten) | −50 / 90 → **−60 / 100** | 90 → **100** | sonra 0 / −330 → **+10 / −340** |
| V2 (2025-12 +80, mahsupsuz) | Mahsuptan Sonra Değişti → **Etkin** | 100 → 100 | 0 / 40 → **−60 / 100** | 40 → **100** | sonra +20 / −280 → **+80 / −340** |
| V3 (2.5.2'nin yıl aşan S4 çiftleri) | Etkin → Etkin | 100 → 100 | −60 / 100 → aynı | 100 → 100 | 0 / −420 → aynı |
| V4 (V0 + Ocak alışı mahsuptan sonra iptal) | Etkin → Etkin | — | — | Şubat ön izleme İ −20 → aynı | — |
- KDV Özeti (Ocak 2027, Geri Al'dan sonra) 'Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)': V1 50,00 → **60,00** TL (Ödenecek 100 değişmedi).
- Yıl Sonu Devri ön izlemesi, ikinci devir (V1; K 31.12.2027, bugün 05.02.2028): 'Mahsuptan Sonra Değişen KDV Ayı Var' DURDURUR → **durdurmaz**.
- Yıl Sonu Devri ön izlemesi, KDV iletileri (Devir Raporu aynı alanları AYNEN yazar — report.mjs koddan okundu):
  - (madde 2) İndirilecek KDV bu aya kayıt girilmeden arttığında (ör. Ekim alışı Ekim mahsubundan sonra iptal → Kasım mahsubu −20 taşıdı → alış Ekim'e yeniden girildi):
    ÖNCE "Kasım 2026 KDV mahsubundan sonra bu aya KDV'li kayıt girildi ya da değişti: İndirilecek KDV -20,00 TL iken 0,00 TL oldu (20,00 TL arttı)."
    SONRA "Kasım 2026 KDV mahsubundan sonra bu aya ya da aynı yılın önceki aylarına KDV'li kayıt girildi ya da değişti (bu ayın İndirilecek KDV'si önceki ayların mahsubundan sonra girilen azalışları da içerir): İndirilecek KDV eksi 20,00 TL iken 0,00 TL oldu (20,00 TL arttı)."
    Yalnız Hesaplanan KDV değiştiyse cümle DEĞİŞMEDİ ("… bu aya KDV'li kayıt girildi ya da değişti: Hesaplanan KDV 100,00 TL iken 120,00 TL oldu (20,00 TL arttı).").
    Eksi tutar bütün KDV satırlarında "-X TL" yerine "eksi X TL" (azalış satırlarında da — tutarlar eksiyse; girdi §5'teki örneklerin hepsi artı, değişmedi).
  - (madde 3) K−1 artığının Neden'i: ÖNCE "Geçen yılın mahsubundan sonra girilen azalışı yalnız bu yılın Aralık mahsubu ayrı satırla düşer." → SONRA "2025 yılının mahsubundan sonra girilen azalışı yalnız Aralık 2026 mahsubu ayrı satırla düşer." (gerçek programda, aralikyok: p2c-s3-ileti-istanbul.txt)
  - (madde 3) Aralık DIŞI kendi yıl azalışı (s3 ekim): neOldu sonu ÖNCE "…(20,00 TL azaldı); Aralık 2026 mahsubunda düşülür." → SONRA "…(20,00 TL azaldı); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi, yeniden mahsupta düşülür." (gerçek programda; iki ayda azalışta Kasım / Ekim satırı da aynı ek)
  - DEĞİŞMEYEN (bekçi testleri + gerçek program): AZALIS_NEDEN, aralikyok neOldu ve adımları, s5 adımları, kilit adımı, IKI_YIL_NEDEN (K−2 — görev metni: açık).

## 2. Madde 1 — ÇEKİRDEK (Y-1): seçilen ölçü ve gerekçe (dar kontrolün önerisinden AYRILDIM)
Ölçü (server/lib/vat-carry.mjs vatOpeningResidue — TEK işlev; bütün okuyucular onu çağırır, §8): açılışın dönem etiketli 191 hücreleri dönem sırasıyla okunur; eksi hücre bekleyen
azalıştır; artı hücre önce bekleyen azalışı karşılar (S4 çiftinin ikinci yarısı — yıl içi ya da yıl aşan); karşılayacak azalış kalmayan artı kısım, dönemi açılışın yılından en az iki
yıl önceyse (önceki yılların mahsupsuz ayı — S-D4A8-2 = B'nin bilinen farkı) SAYILMAZ; devredilen yılda (açılış yılı − 1) önceki gibi nete girer (2.5.2'nin devri o yılın mahsupsuz ayında
durduğu için o yılın bütün ayları mahsupluydu). Kalan net eksi = artık; eksi hücrelere en yeniden başlayarak dağıtılır (önceki gibi).
Gerekçe: dar kontrolün önerisi (fişin SAKLI taşıması = fişteki İ − ayın BUGÜNKÜ İ'si, açılışın eksi hücreleri üst sınır) ayın kendi İ'si mahsuptan sonra değişince yanlış: V4'te (Ocak alışı
100 + 20 Ocak mahsubundan ÖNCE, mahsuptan SONRA iptal) ölçü −40 olur, Ocak fişi artığın tamamını düşmüş sayılır ve Ocak'ın 20 TL azalışı Şubat'a TAŞINMAZ (S4 = A'ya aykırı; P2b kodu doğru
taşıyor — gerileme olurdu; mutant c V4'te kırmızı). Ayrıca Geri Al'dan sonra 'ilk fiş' etkin değildir (yalnız etkin fişe bakan uygulamada V0–V3'te yeniden mahsup 40 — mutant c). Seçilen
ölçü fişe ve ayın bugünkü İ'sine bakmaz, yalnız devrin yazdığı (değişmeyen) açılış hücrelerine bakar; bütün kabul satırlarını geçer (§4).
BİLİNEN SINIR (P2b'de de aynı; gerileme değil): (i) önceki yılın mahsupsuz ayı NET EKSİ (yalnız alıştan iade) ve ondan sonra onu karşılayacak artı hücre yoksa o eksi de artığa girer;
(ii) önceki yılda mahsuptan sonraki azalış (eksi) ile onu karşılayan 2.5.2 mahsubu (artı) ARASINDA mahsupsuz bir ay varsa o ayın artısı azalışı önce karşılar (artık eksik okunur).
İkisi de 2.5.2'nin taşımasının açılıştan kesin çıkarılamadığı seyrek durumlar (fişte ayın kendi payı saklanmıyor); veri yoksa uydurmadım.

## 3. Değişen dosyalar
- server/lib/vat-carry.mjs (vatOpeningResidue — madde 1)
- server/lib/devir/preflight.mjs (kdvMahsupSonrasiIletisi: changeText 'eksi', İ değişiminde cümle, K−1 Neden'i yıl sayısıyla, Aralık dışı azalışın nedeni — madde 2, 3)
- test/devir-p2c-kdv-acilis-253.test.mjs (YENİ, 19 test), test/fixtures/p2c-v252/ (V1–V4 fikstürleri + v252-V*.json üretim kaydı + üretici uret.mjs.txt — v2.5.2'nin GERÇEK koduyla, API'den)
- test/devir-son-o1-kdv-azalis-252.test.mjs, test/devir-p2-kdv-yil-siniri-253.test.mjs (DEĞİŞEN BEKLENTİ, §6)
- server/lib/devir/iletiler.mjs, server/routes/tax.mjs, server/lib/devir/plan-reader.mjs DEĞİŞMEDİ (tek işlev değişti; okuyucular aynı çağrıyı yapıyor).

## 4. Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| 1 Y-1 çekirdek | vatOpeningResidue: S4 çifti eşleştirmesi, önceki yılların karşılanmamış artısı sayılmaz | KABUL V0–V3, V1 ikinci devir, V4, saf 7 test | TAMAM |
| 2 ikinci devrin cümlesi | V1'de ikinci devir durmaz (madde 1); 'kayıt girilmeden artan İ' hâlâ mümkün (gerçek programda kuruldu, §1) → cümle iki yolu söyler, eksi tutar 'eksi X TL' | madde 2 API testi (ret + adımlar izlendi → Kasım 200, ikinci ön izleme temiz); 'yalnız Hesaplanan' bekçisi | TAMAM |
| 3 DÜŞÜK-3 | K−1 Neden'i yıl sayısıyla; Aralık dışı azalışın nedeni | 3 saf test (değişen) + 2 bekçi (girdi §5 aynen); gerçek program s3 ekim / aralikyok | TAMAM |

## 5. Kabul koşullarının sayıları (yeni kod; UTC ve Europe/Istanbul AYNI)
- V0: Ocak Etkin [H 40, İ −60, ödenecek 100]; KDV Özeti 100,00 TL; Geri Al → KDV Özeti (zincir) azalış 60,00 / ödenecek 100,00; ön izleme [40, −60, taşınan −60, 100, izinli]; yeniden 100; mizan 191 0 / 360 −340 (önce = sonra); Şubat taşınan 0.
- V1: aynı + mizan 191 +10,00 (önce = sonra); ikinci devir KDV nedeni [].
- V2: aynı + mizan 191 +80,00.
- V3 (yıl aşan çiftler): aynı; mizan 191 0 / 360 −420 (eski kodla da aynı — 'bugünkü sayılar DEĞİŞMEZ').
- V4: Ocak alışı iptal → Ocak [İ −40, ödenecek 80, Etkin]; Şubat ön izleme taşınan −20, İ −20.
- Yıl içi S4 çifti (dk-p2 s3 'ekim', gerçek program): açılış 191 @ 2026-10 −20 / @ 2026-12 +20; Ocak [4000, 0, 4000, 0], 360 −360, devirli = devirsiz — yeni = eski (p2c-s3-yeni-eski-utc.txt).
- 2.5.3'ün kendi devrinde aynı veri: P2 testleri (devir-p2-kdv-yil-siniri-253, KABUL TABLOSU Y) yeni kodda yeşil — ön denetim bugünkü gibi DURUR (P2'nin kuralı değişmedi).

## 6. Testler — eski kodda kırmızı NEDENİ, yeni kodda yeşil (iki TZ)
- Yeni kod 4abd74c43: p2c-yeni-alan-UTC ve -Europe-Istanbul GEÇTİ 58/58 (p2c 19 + son-o1 + p2 + p2b + birlesik-d-kdv-olgu). Kaynak tarayıcılar (ders 58) p2c-tarayicilar GEÇTİ 78/78.
- Eski kod t253-p2b (ayrı kopya; yalnız yeni / değişen test dosyaları girdi — ders 51): p2c-eski-alan-UTC ve -Europe-Istanbul BAŞARISIZ 32/43, 11 kırmızı, hepsi beklenen nedenle:
  - V1, V2: Ocak 2027 stale true ('Mahsuptan Sonra Değişti'). V1 ikinci devir: ['kdv-mahsup-sonrasi-degisti', "… İndirilecek KDV -60,00 TL iken -50,00 TL oldu (10,00 TL arttı)."].
  - saf: 'iki önceki yıl mahsupsuz alış' artık −3500 (beklenen −6000); 'önceki yılın S4 çiftinden sonra mahsupsuz ay' −3000.
  - madde 2: neOldu "… bu aya KDV'li kayıt girildi ya da değişti: İndirilecek KDV -20,00 TL iken 0,00 TL …".
  - madde 3: 'Geçen yılın … bu yılın Aralık mahsubu' (iki test); '…; Aralık 2026 mahsubunda düşülür.' (bir test).
  - DEĞİŞEN BEKLENTİ: devir-p2 s200 (neden regex) ve devir-son-o1 (d) (neOldu regex) eski kodda kırmızı — beklenen.
  - Eski kodda YEŞİL kalanlar (bilerek): V0, V3, V4 (a dışındaki yanlış yolları ayırt eder — DERS 59), bekçiler (girdi §5 aynen, yalnız-Hesaplanan cümlesi).
- DEĞİŞEN BEKLENTİ (test · önce → sonra · dayanak):
  - test/devir-son-o1-kdv-azalis-252.test.mjs '(d) iki ayda azalış': "…(40,00 TL azaldı\); Aralık 2026 mahsubunda düşülür; …" → "…(40,00 TL azaldı\); Aralık 2026 mahsubu bu kayıttan önce yapıldığı için düşülmedi, yeniden mahsupta düşülür; …" · DÜŞÜK-3 (görev madde 3; DEVİR NEDEN DURDU).
  - test/devir-p2-kdv-yil-siniri-253.test.mjs 's200': neden /Geçen yılın mahsubundan sonra girilen azalışı yalnız bu yılın Aralık mahsubu ayrı satırla düşer/ → /^2025 yılının mahsubundan sonra girilen azalışı yalnız Aralık 2026 mahsubu ayrı satırla düşer\. / · DÜŞÜK-3.
  - Sayı beklentisi değişen eski test YOK.

## 7. DERS 59 TABLOSU (test · beklenen sayı · ayırt ettiği yanlış yollar · ayırt edemediği)
| Test | Beklenen | Ayırt ettiği | Ayırt edemediği / neden |
|---|---|---|---|
| V1 | Etkin, yeniden 100, 191 +10 | a (bütün hücreler: −50 → 90), e (artık yok: 40) | b, b2, c(yalnız etkin fiş hariç) — V1'de K yılı tek hücre; V3 / V4 ayırır |
| V2 | Etkin, yeniden 100, 191 +80 | a (0 → 40), e | b, b2 — V3 ayırır |
| V3 | Etkin, yeniden 100, 360 −420 | b (K yılı: +5 −60 = −55), b2 (artı atılırsa −70), c | a (bütün hücre toplamı burada doğru) — V1 / V2 ayırır |
| V4 | Şubat taşınan −20 | c (fişin saklı taşıması: −40 → Şubat 0), c'nin üst sınırsız ve 'ters kaydedilmiş fiş dahil' biçimleri (V4'te Geri Al yok — aynı sayı) | a, b (V4'te önceki yıl hücresi yok) — V1 / V3 ayırır |
| V0 | Etkin, yeniden 100 | e (artığı hiç saymayan: 40) | a, b, b2 (önceki yıl hücresi yok) — gerileme bekçisi |
| V1 ikinci devir | KDV nedeni [] | a, d (yalnız ön denetimde eski toplam) | — |
| V1 / V2 Geri Al sonrası KDV Özeti azalış satırı | 60,00 | d2 (yalnız KDV Özeti zincirinde eski toplam: 50,00 / satır yok) | Ödenecek satırı (100 — sayı ön izlemeden; bu yüzden azalış satırı okunur) |
| saf 3, 4 | −6000 | a (−3500 / −3000), b2 (4) | — |
| madde 2 API | 'bu aya ya da aynı yılın önceki aylarına' + 'eksi 20,00 TL' | P2b cümlesi ('bu aya', '-20,00 TL') | — |

## 8. Mutant tablosu (mutant · öldüren test · ileti) — /root/destek-ortam/p2c/mut ağacında, UTC; betik p2c-mutant.py.txt; çıktı p2c-mutant-*.txt
| Mutant | Öldüren testler | İleti |
|---|---|---|
| a — bütün dönem hücrelerini netleştir (P2b kodu) | V1, V2, V1 ikinci devir, saf 3 ve 4 | stale true; ikinci devir 'kdv-mahsup-sonrasi-degisti'; −3500 / −3000 |
| b — yalnız K yılının hücreleri | V3, saf 2 (yıl aşan çift), saf 5 | V3 Ocak stale; [] beklenirken artık |
| b2 — önceki yılların bütün artı hücrelerini at (eşleştirmesiz) | V3, saf 4 | V3 artık −70 |
| c — fişin saklı taşıması (dar kontrolün önerisi; açılışın eksi hücreleri üst sınır; yalnız etkin fiş) | V0, V1, V2, V3 (Geri Al'dan sonra fiş yok → yeniden mahsup 40), V4 (Şubat İ 0 ≠ −20), saf 1, 2, 4, 6 | ön izleme ödenecek 40; Şubat taşınan 0 |
| d — yalnız devir ön denetimi eski toplamı okur (plan-reader) | V1 ikinci devir | 'kdv-mahsup-sonrasi-degisti' |
| d2 — yalnız KDV Özeti zinciri eski toplamı okur (tax.mjs vatView owed) | V1, V2 (Geri Al'dan sonra 'Önceki Dönem İndirilecek KDV Azalışı (Aralık 2026)' 50,00 / yok) | ilk koşuda YAŞADI → test güçlendirildi (05739bead), ikinci koşuda öldü |
Not: a, b, b2, c, d d2'den önceki test sürümüyle koşuldu (güçlendirme yalnız bir assert ekledi; o mutantlar zaten kırmızıydı). Madde 2 / 3 ileti mutantı koşulmadı (eski kod kırmızısı aynı işi görüyor).

## 9. KOMŞU LİSTESİ (ana oturum koşacak — ders 10 / 60)
Çıkarma komutları: `git grep -n "vatOpeningResidue\|\.opening()\|opening: table\|opening: kdvTablo" -- server`; `git grep -n "kdvMahsupSonrasiIletisi\|kdvMahsupSonrasiAylar\|kdvMahsupsuzAylar" -- server`;
`git grep -l "vatOpeningResidue\|kdvMahsupSonrasi\|tax/vat-offset\|kdv-mahsup-sonrasi\|onceki-yil-kdv\|kdv-ozeti" -- 'test/*.test.mjs' 'test/e2e/*.mjs'` (83 dosya).
- Okuyucular (tek işlev): routes/tax.mjs figureTable.opening → carriedBefore (ön izleme / yazım / monthPosition), listOf ('Mahsuptan Sonra Değişti'), vatView (KDV Özeti redoMonths + zincir owed);
  lib/devir/plan-reader.mjs kdvMahsupsuzAylar → preflight kdvMahsupSonrasiAylar (ön denetim). NOT: plan-reader 633 (vatOffsetPrev, planın 191 dönem etiketi) vatCarryWalk'u açılışsız çağırır
  (P2'den beri; açılış artığı açılış yılının kendi kalemidir, Aralık 'önceki yıl' payına girmez — bu turda dokunulmadı).
- Testler (zorunlu): test/devir-p2c-kdv-acilis-253, devir-p2b-kdv-k2-253, devir-p2-kdv-yil-siniri-253, devir-son-o1-kdv-azalis-252, birlesik-d-kdv-olgu-252 (bu beşi ajan koştu, iki TZ);
  devir-d4a8-kdv-mahsup, devir-d4a6-kdv-ozeti, devir-d4a9-kdv-devreden, devir-d4a10-kdv-kapsam, devir-d4c4-kdv, devir-d4c4-neden, devir-d3-ileti, devir-kta-is9-mahsup,
  devir-kta-yenile-geri-al, devir-ktb-sirayla-mahsup, devir-ktb-o2-iki-sirket, devir-ktaiade-*, devir-ktapos, kdv-ozeti-kayitsiz-atlama-252, kdv-ozeti-yalniz391-251, c7b-kdv-ozeti-donem-250,
  defter-243-vergi; e2e: senaryo-d5-devir-252 (kartta neOldu aynen), senaryo-d5t2-*, senaryo-d5t3-*, senaryo-kdv-mahsup-sonrasi-251, senaryo-ktb-sirayla-mahsup-252,
  senaryo-kdv-kayitsiz-atlama-252, senaryo-kdv-zincir-251; ders 60: bütün mutabakat ve güvenilirlik testleri (test/mutabakat-*, test/guvenilirlik-221-*, banka-210-mutabakat-araci,
  `npm run test:mutabakat`, `npm run test:guvenilirlik`) + kâhin karşılaştırması (`npm run test:kahin-defter`, `npm run test:kahin-cari`).

## 10. Ekran görüntüleri
ALINMADI (DENENMEYEN): değişiklik yalnız ileti metni ve sayılar; yeni düğme / kutu yok (ders 57 dışı). Ekran yürüyüşü ana oturumda: V1 dosyasıyla KDV Mahsup Fişi listesi (Ocak 2027 'Etkin'),
Yıl Sonu Devri ön izleme kartı (madde 2 / 3 cümleleri — e2e senaryo-d5-devir-252 kart metnini neOldu ile karşılaştırıyor).

## 11. KULLANICIYA SORULMALI
Yok (beklenen sayılar S-P2-ESKI-B = A ve S-D4A8-2 = B'den; görev metninin KABUL TABLOSU ile birebir). Ölçü seçimi (§2) baş mimar bilgisine: dar kontrolün önerisinden gerekçeyle ayrıldım.

## 12. BAŞ MİMAR KARARI GEREKİYOR
- Ölçü seçimi (§2) — dar kontrolün önerdiği 'fişin saklı taşıması' yerine 'açılış hücrelerinde S4 çifti eşleştirmesi'; gerekçe V4 (öneri S4 = A'yı bozar). Ana oturum onaylamazsa geri dönüş tek işlev.
- Madde 2 cümlesi: fişte ayın kendi payı saklanmadığı için 'bu aya' ile 'önceki aylara' AYRILAMAZ; İndirilecek KDV değiştiğinde cümle iki yolu birlikte söylüyor (yalnız Hesaplanan değiştiyse
  bugünkü gibi 'bu aya'). Daha keskin cümle (hangi ay) fişe ayın kendi İ'sini saklamayı (göç) gerektirir — SONRAKİ SÜRÜME.

## 13. SONRAKİ SÜRÜME
- DÜŞÜK-1, DÜŞÜK-2 (görev metni: bu turda kodlanmaz).
- Fişe ayın kendi İndirilecek KDV'sini ayrı saklamak (göç): açılış artığı ve madde 2 cümlesi kesinleşir, §2 BİLİNEN SINIR (i)(ii) kalkar.
- plan-reader 633 vatCarryWalk'un açılışsız çağrısı — bugün etkisiz (yorumla belgelenebilir).

## 14. DOĞRULANMADI
- Devir Raporu'ndaki KDV nedeni: report.mjs dört alanı AYNEN yazıyor (koddan okundu); raporun kendisi koşulmadı.
- §2 BİLİNEN SINIR (i)(ii) v2.5.2 verisiyle kurulmadı (saf testte (i)'nin bugünkü davranışı yazılı: saf 5).

## 15. DENENMEYEN
- Ekran görüntüsü / ekran yürüyüşü (§10); ders 12 (insan hızı) — ana oturum.
- Tam npm test, e2e yığını, komşu taraması, mutabakat / güvenilirlik, kâhin karşılaştırması, hız ölçümü (görev metni: ana oturum / CI).
- Ocak mahsubu Geri Al edilmiş hâlde gelen 2.5.2 dosyası: ayrı fikstür kurulmadı; KABUL testleri Geri Al'ı 2.5.3'te yapıyor — ölçü fişe bakmadığından iki durum aynı (açılış hücreleri aynı).
- 'Ocak'tan sonra Şubat da mahsuplu' 2.5.2 dosyası: kurulmadı (V4 Şubat ön izlemesini 2.5.3'te okuyor).
- İki şirket / yedek geri yükleme, yetkisiz kullanıcı, mobil, kesinti (değişiklik saf hesap + ileti; dokunulmadı).
- Windows: dosyaya dokunan yeni test yok (fikstür geçici klasöre kopyalanıyor — P2b testiyle aynı yol); CI'de okunacak.

## 16. CI listesine eklenecek
Yok (yeni uçtan uca dosyası yok; birim test test/*.test.mjs deseniyle — ci-kapi-listesi yeşil).

## 17. Kılavuz metni önerisi
Yok (kullanıcının yapacağı iş değişmedi; ileti metinleri ekranda kendini açıklıyor).

## 18. Commit listesi (yedek dalı claude/ajan-253-p2c)
- a6f766834 madde 1 + test + V1–V4 fikstürleri
- 05739bead kabul testi güçlendirme (KDV Özeti zinciri; mutant d2)
- 69e4683c1 Kanıt: ilk koşular (yeni / eski iki TZ, mutantlar)
- 2671bf623 rapor — ANA YANIT HAZIR
- 4abd74c43 madde 2 + madde 3 + bekçi testleri + değişen beklentiler
- b384beb44 Kanıt: madde 1–3 alan testleri iki TZ, eski kod kırmızısı, kaynak tarayıcılar, dk-p2 s3
- (bu rapor commit'i)

## 19. Ana oturumun yeniden koşacağı komutlar
- `TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 node --test test/devir-p2c-kdv-acilis-253.test.mjs test/devir-son-o1-kdv-azalis-252.test.mjs test/devir-p2-kdv-yil-siniri-253.test.mjs test/devir-p2b-kdv-k2-253.test.mjs test/birlesik-d-kdv-olgu-252.test.mjs` (+ TZ=Europe/Istanbul)
- Eski kod kırmızısı: `git worktree add --detach <kopya> t253-p2b`, yeni test + test/fixtures/p2c-v252 + iki değişen test kopyalanır, aynı komut (beklenen 11 kırmızı, §6).
- Fikstür yeniden üretimi: `git worktree add --detach <v252> v2.5.2`; `cp test/fixtures/p2c-v252/uret.mjs.txt <klasör>/uret.mjs`; `ROOT=<v252> OUT=<boş> KIP=V1 HUKUK_LICENSE_URL=http://127.0.0.1:9 node uret.mjs` (V1–V4; çıktıdaki kdvAcilislari / mahsuplar v252-V*.json ile aynı olmalı).
- Mutantlar: docs/kanit/2026-12-13/p2c/p2c-mutant.py.txt (`python3 -I mutant.py <a|b|b2|c|d|d2>` sınama kopyasında, sonra yeni test).
- dk-p2 s3: `KOK=<ağaç> SENARYO=ekim|aralikyok node s3-yil-siniri.mjs` (8a7212582:docs/kanit/2026-12-13/dk-p2/).
