# 2.5.2 ana oturum — KİLİT TUR 4a yeniden koşusu, eski kod kırmızısı, hız kabulü, tam test

Birleşen iş: KİLİT TUR 4a (t252-kilit4a-uc = dd21c6c1b; yedek dalı claude/ajan-252-kilit4a) — S-KLDK-1 = A: Kural Farkı Düzeltme Fişi
yerinde dururken ileri alınan Dönem Kilidi, fişin düzelttiği günden önceye inmedikçe geri alınabilir; ret iletisi en erken günü ve üç
adımı yazar (D BM-K4A-1). Sınama ağacı (bellekte, /dev/shm/sa-k4a): t252-k4a-sinama2 = 7295b589c = çalışma dalı (814ee339f) + KİLİT TUR 4a.
Çalışma dalındaki birleşim (4e485d555) bu ağaçla kodda BİREBİR (server, client, test, tools, package.json, iş akışları — `git diff` boş);
aradaki çalışma dalı commit'leri yalnız belge. Her adım `tools/kanit.mjs kos` ile (`kanit-araci/` json + günlük, `konsol/`, `ADIMLAR.txt`);
betikler `betik/` (kosk.sh parçalar Y / YE / D / MUT / W / WE / B / P8a–P8d; kosk-hiz.sh + olc.mjs hız; hiz-ozet.py), hız ham çıktıları
`olcum/`, 2.5.1 verisiyle devir ön denetimi sondası `devir-onden/`.

| Adım | UTC | Europe/Istanbul |
|---|---|---|
| Y yeni test dosyası (S-KLDK-1) | 3 / 3 | 3 / 3 |
| YE ESKİ KOD (814ee339f kopyası + yalnız iki yeni dosya; fikstür ESKİ hâliyle — ders 23, 51) | 0 / 3 (3 KIRMIZI) | 0 / 3 (3 KIRMIZI) |
| D kilit komşuları (bütün kilit*.test.mjs) | 124 / 124 | 124 / 124 |
| MUT mutasyon (kendi kopyamda, R1–R9, M7–M9, M11, N7) | 14 / 14 | 14 / 14 |
| W ekran senaryosu senaryo-kilit4a-252 | 35 / 35 | 35 / 35 |
| W komşu ekran: kural farkı 251 / bağ izi 251 | 12 / 12 · 7 / 7 | 12 / 12 · 7 / 7 |
| WE ekran senaryosu ESKİ KODDA | 6 / 16 (10 KIRMIZI) | — |
| B devir ön denetimi: (c) birleşimi f6f9f6193 ↔ yeni, aynı veri | fark 0 satır | fark 0 satır |
| P8a–P8d tam npm test (bütün test/**/*.test.mjs, dört parça — TEST BÖLME) | 1.810 + 1.586 + 1.837 + 1.591 = 6.824 / 6.824 | — |
| ci-kapi-listesi (yeni ekran senaryosu listelerde) | 4 / 4 | 4 / 4 |

Eski kod kırmızılarının nedeni (günlüklerde okundu): YE — geri alma isteği eski kodda 409 (beklenen 200) ve ileti fişin düzelttiği gün
yerine şimdiki kilit dönemini yazıyor; WE — 'dönem fişin düzelttiği gün', 'en erken gün yazıda', 'üç adım yazıda', 'Ters Kaydet pasif'
denetimleri kırmızı, kalan 6 kırmızı yeni kodda olan öğeleri bekleyen zaman aşımı (o adımlar eski kodda ekrana gelmiyor) → BEKLENEN NEDEN
(ders 38). WE'de yeşil kalan 6 denetim fişsiz yol ve sayfa hatası yok denetimi.

B koşusunun 08:39–08:57 denemesi GEÇERSİZ (eski taraf ölçüm kilidini beklerken süre sınırına takıldı, çıktı boş; dosyalar
`konsol/gecersiz-B-0839/`); betik düzeltilip 09:00'da yeniden koşuldu — sonuç yukarıdaki satır.

## Hız kabulü (ders 53 (a); ölçüm kilidi; temiz-100k'nın her koşuda taze kopyası; 3 tur × 4 koşu, iki sıra ABBA + BAAB)
Dönem Kilidi ileri alma 5.005 ↔ 5.006 ms, kilit kartı okuma 3,6 ↔ 3,7 ms, kilitsiz kart aynı; geri alma dengeli toplam 3.267 → 3.416 ms
(ABBA +7,8 %, BAAB +1,3 % — koşu ortalamaları yeni 3.151–3.554, taban 3.210–3.338: fark koşular arası oynamanın içinde); kaldırma
811 → 842 ms. Ölçülen veride etkin Kural Farkı fişi yok → değişen işlev eskisiyle aynı yerden döner. KABUL — kötüleşen yol yok (D BM-K4A-1 EK).

## 2.5.1 verisiyle devir ön denetimi (BM-K4A-2)
`devir-onden/`: 2.5.1'in gerçek koduyla üretilmiş veride, 2.5.1'den gelen 'kilit fişin düzelttiği günden önce' durumunda kilit kartı yazısı
yanlış (eski ↔ yeni çıktılar) → KİLİT TUR 4b'ye (iş listesi D BM-K4A-2). Bu birleşimi durdurmaz (davranış 4a'dan önce de aynı).

Ekran görüntüleri (senaryo-kilit4a-252, iki TZ + eski kod) not defterinde tutuldu, depoya konmadı (boyut); senaryonun adımları yukarıda.
