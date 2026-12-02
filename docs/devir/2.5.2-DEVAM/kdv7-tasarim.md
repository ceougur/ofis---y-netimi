# KDV-7 (2.5.2) — tasarım notu: S-DKA-1 (ORTA-1) öneri A + DÜŞÜK (1)(2) + rastgele sınıf

Görev metni: `docs/devir/2.5.2-DEVAM/kdv7-istem.txt`. Taban: `t252-kdv7-taban` (9f560d9f). Bu not koddan ÖNCE yazıldı (İş 0).

## 1. Nasıl bozulur? (test listesi buradan çıkar)
1. SIRA: kayıtsız ay atlanır, sonraki ay mahsup edilir; önceki ayın alışı İptal Et (a) bu mahsuptan ÖNCE (S-DKA-1 AYNEN), (b) SONRA (V3), (c) ikisi
   arasında bölünmüş iki iptal (kısmi).
2. KİLİT: Dönem Kilidi kayıtsız ayı kapsıyor / kapsamıyor; onarım (geri al → kayıtsız ayı mahsup et → yeniden mahsup) kilitte reddedilir.
3. ARDIŞIK kayıtsız aylar (iki kayıtsız ay atlanır), kayıtsız ay ile fiş arasında mahsupsuz KDV'li ay.
4. AY SONU: bugün ayın son günü, o ay da mahsuplu, sonra önceki ayın alışı İptal Et (DÜŞÜK 1); yıl sonu (31.12 — azalış ertesi yılın Ocak'ına).
5. NET TUTAR: fişten sonra ayın kendi alışı ARTAR, önceki ayın alışı azalır (DÜŞÜK 2) — azalış satırının adı.
6. DÖNEM SEÇENEKLERİ: tek ay, iki ay, çeyrek, Bu Yıl, Tüm Zamanlar, ay ortası aralık; ekran = PDF = Excel.
7. İKİ ŞİRKET (ders 17), iki saat dilimi (TZ=UTC / Europe/Istanbul), eski veri (taban kodun yazdığı fişler — şema değişmez).
8. Fiş Ters Kaydet (geri al) + yeniden mahsup; mizan 190 / 191 / 391 / 360.

## 2. Yeniden üretim — TABAN kod (iki TZ AYNI; betik ve ham çıktı `docs/kanit/2026-12-02/kdv7-uretim/`)
Veri (KDV %20, bugün 03.09.2026): Ocak satış KDV 2.000 / alış 1.000; Şubat 1.000 / 500 (İptal Et edilen alış); Mart 400 / 200; Nisan 500; Mayıs 300;
Haziran 200 / 100; Temmuz KAYITSIZ; Ağustos satış 200. Ocak–Haziran mahsup (1.000 / 500 / 200 / 500 / 300 / 100).

| Vaka | Adım | Rapor (Önceki / Ödenecek / Sonraki) | Fiş / ön izleme | Defter (mizan) | Notlar |
|---|---|---|---|---|---|
| V1 S-DKA-1 kilitsiz | Şubat alışı İptal Et → Temmuz atlanır → Ağustos mahsup | Temmuz 0 / **500** / 0 (+ 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' 500); Ağustos 0 / **200** / 0; Temmuz–Ağustos 700; Bu Yıl 3.300 = 391 − 191 | Ağustos fişi 0 / **700** / 0; Temmuz ön izleme 0 / 500 / 0 ENGEL (sonraki ay mahsuplu) | 31.08: 360 alacak 3.300 (= fişler); 191 / 391 / 190 = 0 | Ağustos / Eylül / Bu Yıl: 'Zincirle Uyuşmayan Mahsup Fişi' (Ağustos 700 ↔ 200) + 'Mahsup Edilmemiş Ay: Temmuz' |
| V2 aynı + Dönem Kilidi 31.07 | onarım: Ağustos geri al → Temmuz mahsup → Ağustos | AYNEN V1 (kilit sayıları değiştirmez) | Temmuz mahsubu **RED 409** 'kapanmış dönemde'; Ağustos yeniden 0 / 700 / 0 | 360 3.300 | notlar kalıcı — onarılamıyor |
| V3 sıra farkı (b) | Ağustos mahsup ÖNCE, İptal Et SONRA | Temmuz 0 / 500 / 0; Ağustos 0 / 200 / 0; Eylül 0 / 0 / 0; Bu Yıl 3.300 | Ağustos fişi 0 / 200 / 0 (azalış düşülmedi); Eylül ön izleme 0 / **500** / 0 | — | 'Zincirle Uyuşmayan' (Ağustos 200 ↔ 200) + 'Mahsup Edilmemiş Ay: Temmuz'; rapor Temmuz, defter (Eylül mahsubunda) Eylül |
| V4 DÜŞÜK (1) bugün 31.08 | Temmuz satış 500 (kayıtlı); Ocak–Ağustos mahsup; İptal Et | Bu Yıl 3.300 ↔ 391 − 191 = **3.800**; Tüm Zamanlar aynı; azalış hiçbir ayda yok, not yok | Eylül ön izleme 0 / 500 / 0 | — | 01.09'da Bu Yıl / Tüm Zamanlar 3.800, Eylül 'Önceki Dönem … (Şubat 2026)' 500 |
| V5 DÜŞÜK (2) | Ocak–Haziran mahsup; Şubat alışı İptal Et (−500); SONRA Haziran alış KDV +300 | Haziran 0 / 100 / 0 + satır 'Önceki Dönem İndirilecek KDV Azalışı (Şubat 2026)' **300** (Haziran fişi azalışı düşmedi — 300 Haziran'ın kendi artışı); Temmuz 0 / 200 / 0 (kalan 200) | Haziran fişi 100 (değişmedi); Temmuz ön izleme 0 / 200 / 0 | — | sayılar doğru (S4 = A netleştirmesi), ad yanıltıcı |

## 3. Kök neden
`server/routes/tax.mjs` `vatView` → `runChain`: küçük tur 8'den beri kayıtsız ay, S4 birikimi (önceki fişlerden sonra girilen İndirilecek KDV azalışı) varsa
mahsupsuz ay gibi ADIM alır. Kayıtsız ay ATLANIP sonraki ay mahsup edildiyse ve azalış o fişten ÖNCE girildiyse azalışı fiş zaten düşmüştür (ön izleme S4'ü
etkin fişlere göre hesaplar); zincir ise azalışı kayıtsız ayda düşer, fişin S4 emilimi zincirinkiyle uyuşmaz (−500 ↔ 0) → fiş 'zincirle uyuşmayan' sayılır, rapor
zinciri gösterir. Onarım kayıtsız ayın mahsubunu ister; Dönem Kilidi o ayı kapsıyorsa yapılamaz.
DÜŞÜK (1): zincir bugünkü aya kadar dolaşır; bugünkü ay da mahsupluysa (ayın son günü) azalışın düşüleceği ay (sonraki ay) zincirde yok.
DÜŞÜK (2): azalış satırının tutarı = ayın bugünkü İndirilecek KDV'si − ayın sonucunda kullanılan İndirilecek KDV (fişten gelen ayda fişin saklı İ'si). Fiş azalışı
düşmediyse bu fark ayın fişten sonraki kendi artışıdır (S4 = A netleştirmesi defterde de böyle — sayılar doğru); satır yine 'Önceki Dönem İndirilecek KDV Azalışı' diye adlanıyor.

## 4. Tasarım
### 4.1 Öneri A (S-DKA-1)
Kayıtsız ay (391 / 191 satırı ve etkin fişi yok) S4 birikimi olsa da, kendisinden SONRAKİ İLK etkin fiş o birikimi (zincirin o aydaki azalışı kadar) ZATEN
DÜŞMÜŞSE adım almaz. 'Fişin düştüğü azalış' defterin (ön izlemenin) S4 muhasebesiyle ölçülür — yeni sorgu yok, bellekte:
`düşülen(F) = min(0, C(F) + (bugünkü İ(F) − saklı İ(F))) − min(0, C(F))`, `C(F)` = F'den önceki etkin fişlerin birikimi (`carriedBefore`). V1'de C = −500, F'nin farkı
+500 → düşülen 500 ≥ 500 → Temmuz adım almaz; Ağustos fişi zincirde (devreden ve S4 eşit) → rapor = fiş = 700, azalış satırı Ağustos'ta (Şubat 2026) 500; not yok.
Kilitli / kilitsiz aynı (onarım gerekmez). Ön izleme / fiş / defter / şema DEĞİŞMEZ.
Kayıtsız ayın tek ay raporu (0 / 0 / 0) artık engelli ön izlemesinden (0 / 500 / 0, 'sonraki ay mahsuplu' ENGEL) ayrılır — öneri A'nın örneği ('Temmuz 0') bunu
söyler; rastgele testin 'kayıtsız ay = ön izleme' değişmezi ENGELİ 'sonraki ay(lar) mahsup edilmiş' olan ay için aranmaz (ön izleme o sayıyı yazamaz).

### 4.2 Öneri A'nın SÖYLEMEDİĞİ (KODLANMAZ — KULLANICIYA SORULMALI)
V3 (İptal Et fişten SONRA: fiş azalışı düşmedi) ve kısmi (fiş azalışın bir kısmını düştü): öneri A 'zaten düşmüşse' der; düşmediğinde kayıtsız ay bugünkü gibi adım
alır (küçük tur 8 kararı) — rapor Temmuz, defter (sonraki mahsupta) Eylül. Seçenekler raporda.

### 4.3 DÜŞÜK (1)
Bugünkü ayın etkin fişi varsa (son gün mahsubu) zincir bir ay ileri (sonraki ay) dolaşır; o ay kayıtsız-ay kuralıyla (birikim varsa) adım alır — Bu Yıl (31.12
dışında) aynı gün 3.800. Aralığın sonu bugünkü ay ya da sonrasıyken azalışın düşüleceği ay aralığın DIŞINDAYSA (Tüm Zamanlar ayın son günü; Bu Yıl 31.12) sayılar
değişmez, yeni not 'İndirilecek KDV Azalışı Düşülecek Ay' (ay: tutar (kaynak ay) + 'sonraki ayın mahsubunda düşülür; bu aralığın sayılarına girmedi').

### 4.4 DÜŞÜK (2) (yalnız ad / metin)
Fişten gelen ayda azalış satırı fişin düştüğünden FAZLA ise (fiş birikimin tamamını düşmemiş: saklı İ > bugünkü İ + birikim) tutar 'mahsup fişi ile bugünkü İndirilecek
KDV farkı'dır (ayın fişten sonraki artışı ya da fişin düştüğü azalış — veriden ayırt edilemez; defter de ayırt etmez). Bu ayda satırın adı 'Mahsup Fişi ile Bugünkü
İndirilecek KDV Farkı (Şubat 2026)'; notta o ayın kalemi '(Şubat 2026; mahsup fişi ile bugünkü İndirilecek KDV farkı)'. Öbür aylarda ad AYNEN. Sayı değişmez.
Ekran = PDF = Excel (aynı özet / satır dizisi).

### 4.5 Rastgele sınıf
`test/kdv-ozeti-rastgele-251.test.mjs`'e üçüncü `it`: 'kayıtsız ay atlanarak sonraki ayın mahsubu' — kayıtsız ay, önceki aylar mahsup, önceki ayın alışı İptal Et
(fişten ÖNCE), kayıtsız ay atlanıp sonraki ay(lar) mahsup; yarısında Dönem Kilidi kayıtsız ayın sonuna. Değişmezler: her etkin fişin tek ay raporu = fiş (ve
'Zincirle Uyuşmayan' yok); kayıtsız ayda Ödenecek 0 ve azalış satırı yok; aralık Ödenecek − Sonraki + Önceki = 391 − 191; rapordaki fişli ayların Ödenecek
toplamı = mizan 360. Süre bütçesi: mevcut dosyanın süresinin %20'si.

### 4.6 Mutantlar (en az üç)
M1 adım alma koşulu (düşülen ≥ birikim → her zaman adım / hiç adım), M2 'sonraki ilk fiş' yerine son fiş, M3 kilit kapsamı (kilitli ayı atla), M4 ay seçimi (span
uzatması yok / iki ay), M5 DÜŞÜK (2) koşulu ters.
