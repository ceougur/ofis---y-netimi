# P345f — RAPOR (son)

ANA YANIT HAZIR: YOK — DUR (17:35 UTC). Önerilen tek satırlık düzeltme kabul koşulunu sağlamıyor: parçasız N45 ailesini düzeltiyor ama matrisin MEVCUT M45 hücresini ve yeni komşu P01'i bozuyor (ikisi de t253-p345d'ye döner). Daha küçük ya da başka tek satırlık bir koşul da yok: gereken bilgi devir açılışında tutulmuyor. → BAŞ MİMAR KARARI GEREKİYOR / KULLANICIYA SORULMALI (aşağıda). Dalın ucunda ÜRETİM KODU DEĞİŞMEDİ (yalnız test + kanıt + rapor); öneri A'nın farkı `docs/kanit/2026-12-17/p345f/oneri-a.diff`.

SÜREN KOŞU: yok (bütün koşular bitti; son: p345f-kaynak-tarayan-utc 17:33 UTC, çıkış 0).

Ortam (17:14 UTC): yük 0,87 / 4 çekirdek, bellek grubu boş ~13,5 GB, disk boş 27 GB; koşular sırasında yük en çok 1,83.

## 1. Değişen gözlenebilir davranış
YOK — üretim kodu değişmedi (DUR). Öneri A uygulanırsa (ölçüldü, iki TZ aynı):
- Parçasız devir kartı, yeni yılda "Hangi Taksite" bağlı tahsilat + Taksit İadesi / karşılıksız çek (N45): cari kartı Gecikmiş 800 → 1.000; Alacak Yaşlandırma [VG 1.000 · 31–60 800] → [800 · 1.000]; Taksit Kartları 1. taksit 200 / 800 → 0 / 1.000, 2. taksit 0 / 1.000 → 200 / 800 (= devirsiz). N47 Gecikmiş 300 → 600, N48 500 → 900, N49 300 → 700, N53 500 → 800, L03 (kilitten sonra) 500 → 800.
- AMA M45 (K'de cari tahsilatıyla kapanmış taksitli kart + fatura şüpheli; 2027 bağlı 2. taksit 400 + iade 400): cari kartı Gecikmiş 400 → 800 (devirsiz 400); Yaşlandırma [1.000 · 0 · 1.000] → [600 · 0 · 1.400]; Taksit Kartları 1.000 / 0 · 0 / 1.000 → 600 / 400 · 400 / 600; Nakit Akış 20.11.2026 400 + 20.01.2027 1.000 → 20.11.2026 400 + 400 + 20.01.2027 600. (t253-p345d'deki hâl — P345e raporunda "M45 Gecikmiş 400 → 800 kapandı".)
- VE P01 (K'de 1. taksite BAĞLI 500; 2027 bağlı 2. taksit 300 + iade 600): devirli Gecikmiş 800 → 1.000 (devirsiz 800); Yaşlandırma [1.000 · 0 · 800] → [800 · 0 · 1.000]; taksitler 200 / 800 · 0 / 1.000 → 0 / 1.000 · 200 / 800.
- Bakiye, Toplam, Mizan 120 / 128 / 129 her durumda aynı; fark kapama sırasında (Gecikmiş, dilim, kart, Nakit Akış, takvim, Geciken Taksitler).

## 2. Kök neden (koddan; `server/lib/obligation-queue.mjs` ve `server/lib/accounts.mjs:166–196`)
Devir kartının K'de kapanmış payı yeni dosyada TEK açılış satırıdır (`devirOpening`, tutar). Devirsiz dosyada (lib/plans.mjs allocate) o paranın türü sonucu belirler:
| K'deki para | Devirsizde iade / karşılıksız | Örnek hücre | t253-p345e (blok çalışır: açılış havuz DIŞI) | Öneri A / t253-p345d (blok çalışmaz: açılış bağsız havuz) |
|---|---|---|---|---|
| Karta BAĞSIZ tahsilat | önce bu havuzdan düşer | N45 / N47 / N48 / N49 / N53 / L03 | YANLIŞ | DOĞRU |
| Karta "Hangi Taksite" BAĞLI tahsilat | taksitinde kalır, iade EN YENİ taksitten keser | P01 | DOĞRU | YANLIŞ |
| Cari tahsilatı (kart dışı) taksiti kapatmış | kartın havuzunda değil, iade bağlı payı keser | M45 | DOĞRU | YANLIŞ |
Açılış satırı bu ayrımı taşımıyor → `if (...)` koşulunun HİÇBİR biçimi üç satırı birden doğru yapamaz (yeni dosyada K dönemi kart hareketleri yok). Kullanıcı kararının öncülü ("parçasız kart t253-p345d davranışına, yani devirsize döner") yalnız birinci satır için doğru.
Aynı kök, İKİNCİ DEVİRDE de (ÖNCEDEN VAR — t253-p345d, t253-p345e, öneri A'nın üçünde de): 2027'de bağlı tahsilat + iade sonrası taksit dağılımı ikinci devrin tek açılışına (en eski taksitten) yazılıyor → 2028 Taksit Kartları / takvim / Nakit Akış / Geciken Taksitler hiç devredilmemiş eşten farklı (dilim, Gecikmiş, bakiye, rapor toplamları, Mizan aynı — hepsi 90+). Ör. N45 2028: hiç taksitler 0 / 1.000 · 200 / 800, Nakit Akış 20.11.2026 1.000 + 20.01.2027 800; iki kez devredilmiş 200 / 800 · 0 / 1.000, 800 + 1.000. N47 / N48 / N49 / N53 / L03 aynı biçimde; N52 / P01 / P02 aynı.

## 3. Değişen dosyalar
- `test/devir-p345e-matris-253.test.mjs` — PARÇASIZ DEVİR KARTI bölümü (PARCASIZ_HUCRELER, BEKLENEN_PZ, yeni describe; TUM_KODLAR'a eklendi). Mevcut 17 testin hiçbiri değişmedi.
- `docs/kanit/2026-12-17/p345f/**` — ham çıktılar, analiz, öneri farkı, mutant farkları, betikler.
- `docs/devir/2.5.3-DEVAM/p345f-rapor.md` — bu rapor.
- Üretim kodu: değişmedi (öneri A yalnız kanıtta).

## 4. Madde tablosu
| Madde | Yapılan | Test | Durum |
|---|---|---|---|
| Yeni hücreler (N45, N47, N48, N49, N52, N53, L03 + komşular P01, P02; kilit 03.01.2027; ikinci devir) | yazıldı, ELLE devirsiz sayılar (N45 / N48 / N53 girdi §1 / §1b, öbürleri allocate kuralından elle) | matrisin yeni bölümü (6 test) | tabanda kırmızı (beklenen neden), t253-p345d'de N hücreleri yeşil — P01 kırmızı (aşağıda) |
| Tek satırlık düzeltme (`targets.length && devirParts.length`) | uygulandı, ölçüldü, GERİ ALINDI | matrisin tamamı iki TZ | KABUL DIŞI: M45 (mevcut matris) ve P01 kırmızı → DUR |
| Koşulun öbür sonuçları (`git grep reserve`) | aynı koşul `reserve` haritasını (yalnız `:1265` havuz döngüsü okur) ve kilit sınırı geri almayı (`lockTaken`, blok içinde) yönetir; başka kullanım yok | — | okundu |
| YÜKSEK-C `neg` | dokunulmadı | — | kullanıcı kararı |
| BİLİNEN FARK hücreleri (N31 / N38 / N39 / N33 / N40–N44) | YAPILMADI | — | DENENMEYEN — bugünkü sayılar karara (A / B / C) bağlı; DUR |
| 2.5.2 E5 fikstürü | YAPILMADI | — | DENENMEYEN — aynı neden; dk-p345e v252b E5 = N45 sınıfı |
| Mutantlar | A1 (eski koşul = taban), A2, A3, A4 | matris | hepsi öldü (tablo §7) |

## 5. Yeni hücrelerin kırmızı / yeşil tablosu (iki TZ: UTC ve Europe/Istanbul aynı — analiz-utc.txt / analiz-ist.txt)
Sayılar: Alacak Yaşlandırma [VG · 1–30 · 31–60] ve cari Gecikmiş; devirsiz eş bütün kodlarda aynı.
| Hücre | Devirsiz (ELLE = program) | t253-p345e devirli (TABAN) | t253-p345d devirli | Öneri A devirli |
|---|---|---|---|---|
| N45 | [800 · 0 · 1.000] G 1.000 | [1.000 · 0 · 800] G 800 KIRMIZI | = devirsiz | = devirsiz |
| N47 | [600 · 0 · 600] G 600 | [900 · 0 · 300] G 300 KIRMIZI | = | = |
| N48 | [600 · 0 · 900] G 900 | [1.000 · 0 · 500] G 500 KIRMIZI | = | = |
| N49 | [600 · 0 · 700] G 700 | [1.000 · 0 · 300] G 300 KIRMIZI | = | = |
| N52 | [1.000 · 0 · 800] G 800 | = | = | = |
| N53 | [700 · 0 · 800] G 800 | [1.000 · 0 · 500] G 500 KIRMIZI | = | = |
| L03 (kilitten sonra) | [700 · 0 · 800] G 800 | [1.000 · 0 · 500] G 500 KIRMIZI | = | = |
| P01 | [1.000 · 0 · 800] G 800 | = | [800 · 0 · 1.000] G 1.000 KIRMIZI | [800 · 0 · 1.000] G 1.000 KIRMIZI |
| P02 | [1.000 · 0 · 1.000] G 1.000 | = | = | = |
| M45 (mevcut matris) | [1.000 · 0 · 1.000] G 400 | = | [600 · 0 · 1.400] G 800 KIRMIZI | [600 · 0 · 1.400] G 800 KIRMIZI |
| 2028 N45 / N47 / N48 / N49 / N53 / L03 (Taksit Kartları, takvim, Nakit Akış, Geciken) | hiç | iki ≠ hiç | iki ≠ hiç | iki ≠ hiç (ÖNCEDEN VAR) |
Test sonuçları (`node --test`, kanit.mjs): TABAN t253-p345e 19 / 23 (4 yeni test kırmızı, nedenleri: "devirli N45" ELLE, "her hücre … kilitten önce", rapor toplamları, 2028), iki TZ aynı; t253-p345d 5 / 23 (eski 17'nin 11'i beklenen nedenle + yeni bölümde P01 + 2028; 2.5.2 bölümü kopyada fikstür olmadığından iptal — o kopyanın sorunu); öneri A 17 / 23 iki TZ (M45: "her hücre" + "rapor toplamları"; yeni bölüm: P01 ELLE / her hücre / rapor toplamları; 2028).
Kırmızı iletileri okundu (ders 7 / 38): tabanda "devirli N45 … dilim [1000,0,800,…] beklenen [800,0,1000,…]"; A'da "M45 yaşlandırma: devirsiz [1000,0,1000,…] · devirli [600,0,1400,…]", "devirli P01 …".

## 6. DERS 59 TABLOSU
| Test | Beklenen | Ayırt ettiği yanlış yol | Ayırt edemediği |
|---|---|---|---|
| N45 / N47 / N48 / N49 / N53 / L03 ELLE + devirli = devirsiz | N45 G 1.000 … | açılışı havuz dışı sayan (taban; mutant A1, A3, A4) | — |
| P01 ELLE + devirli = devirsiz | G 800; 200 / 800 · 0 / 1.000 | açılışı her zaman bağsız havuz sayan (t253-p345d, öneri A, mutant A2) | — |
| N52 | G 800 | bağsız tahsilatta da bağlı payı kesen | taban ile A'yı ayırmaz |
| P02 | G 1.000 | — | bütün kodlarda aynı (eski yolun bekçisi) |
| 2028 her alan | hiç = iki | ikinci devrin tek açılışı (bütün kodlarda kırmızı — ÖNCEDEN VAR) | — |
| M45 (mevcut) | G 400 | açılışı bağsız havuz sayan (A, A2) | — |

## 7. Mutant tablosu (öneri A'nın üstüne; UTC; `mut-A*.diff`)
| Mutant | Değişiklik | Sonuç | Öldüren |
|---|---|---|---|
| A1 | eski koşul (`|| …devirOpening`) = t253-p345e | ÖLDÜ | yeni bölüm: N45 / N47 / N48 / N49 / N53 / L03 (4 test) |
| A2 | blok hiç çalışmaz (`false && …`) | ÖLDÜ | ana matris M27 / M36 / M45 + P01 (6 test). NOT: görev metninin beklediği Y1 / Y9 / K1 (M08 / M34 / M12) bu mutantta YEŞİL kalıyor — o hücreleri blok değil başka yol kapatıyor; bloğun yük taşıdığı mevcut hücreler M27 / M36 / M45 |
| A3 | koşul yalnız `devirOpening` | ÖLDÜ | yeni bölüm N45 ailesi (4 test); ana matris yeşil (parçalı kartın açılışı hep var — bu mutantı yalnız yeni hücreler ayırıyor) |
| A4 | parçasız kartta açılışı başka yoldan (son `net < 0` kesiminde) havuz dışı sayar | ÖLDÜ | yeni bölüm N45 ailesi + 2.5.2 E3 (5 test) |

## 8. KOMŞU LİSTESİ (ana oturum koşar; öneri A ya da başka fark alınırsa — ders 10 / 60)
- `git ls-files 'test/*obligation*.test.mjs' 'test/devir*.test.mjs' 'test/*yaslandirma*.test.mjs' 'test/*supheli*.test.mjs' 'test/*taksit*.test.mjs'` (176 dosya); `git grep -l -E "karsiliksiz|bounce|Taksit İadesi" -- 'test/*.test.mjs'` (41 dosya).
- Bütün mutabakat ve güvenilirlik testleri: `npm run test:mutabakat`, `npm run test:guvenilirlik`, `test/banka-210-mutabakat-araci.test.mjs`, `test/guvenilirlik-221-*.test.mjs`.
- Kâhin: `npm run test:kahin-cari`, `npm run test:kahin-defter`.
- Çağıranlar (dk-p345e NE ARA (c)): withDevir → queueOnce (bütün borç sırası okuyucuları), overview.mjs (Gecikmiş / mobil özet), report-center.mjs (Alacak Yaşlandırma), devir/plan.mjs doubtfulShares.

## 9. KULLANICIYA SORULMALI (fren — ders 46 / 53; para / kapama sırası — ders 43; 5 dk yetkisi YOK)
S-P345F-1: Parçasız devir kartında yeni yıl iadesi / karşılıksız çeki hangi K parasından düşelim? Devir açılışı K'deki paranın türünü (karta bağsız / "Hangi Taksite" bağlı / cari tahsilatı) tutmuyor; tek koşulla üçü birden devirsiz gibi olamaz.
- A' (ÖNERİ): öneri A'nın tek satırı + M45 ve P01 testte AÇIK BİLİNEN FARK (ÖNCEDEN VAR — t253-p345d'deki hâl). Sonuç: en yaygın görünen biçim (kartın taksit tahsilatı, "Hangi Taksite" seçilmeden) devirsizle aynı; K'de bağlı tahsilatlı ya da cari tahsilatıyla kapanmış kartta yeni yıl iadesinde Gecikmiş / dilim / kart farkı (M45: Gecikmiş 800, devirsiz 400; P01: 1.000, devirsiz 800). Parçalı kartta P345e'nin düzeltmeleri kalır; B'nin her hücrede yaptığından kötü değil (parçasız kartta A' = t253-p345d = B). Bedel ~1 saat (test BİLİNEN FARK listesi + tek dar kontrol).
- B (S-DKP345E-FREN'de önceden kararlaştırılan): t253-p345d + YÜKSEK-3 tek satır. Parçasız kartta A' ile aynı; parçalı kartta P345e'nin düzeltmeleri gider (dk-p345d YÜKSEK-1 / 2 BİLİNEN SINIR). Bedel ~1 saat.
- C: t253-p345e olduğu gibi (N45 ailesi BİLİNEN SINIR — Gecikmiş 800, devirsiz 1.000).
- D (2.5.4): devir, kart açılışını türüne göre ayrı yazar (karta bağsız / taksite bağlı taksit kimliğiyle / cari kaynaklı) ve ikinci devir taksit dağılımını taşır; borç sırası buna göre netler. Bu üç satırı ve 2028 sınıfını birlikte kapatır; devir/plan.mjs / apply.mjs + 2.5.2 dosyaları için geri dönüş gerekir (bu turun alanı dışı).
- Uç durum böyle kalsın (BİLİNEN SINIR): C ile aynı.
Bakiye, Toplam, Mizan 120 / 128 / 129 bütün seçeneklerde aynı. Yaygın programlarda nasıl: okunmadı.
S-P345F-2 (2028, ÖNCEDEN VAR, bütün kodlarda): ikinci devirden sonra parçasız kartın Taksit Kartları / Nakit Akış / takvim günleri hiç devredilmemiş eşten farklı (dilim, Gecikmiş, rapor toplamı, Mizan aynı). ÖNERİ: BİLİNEN SINIR, D ile 2.5.4; testte AÇIK BİLİNEN FARK listesine (bugün testte eşitlik iddiası — kırmızı).

## 10. BAŞ MİMAR KARARI GEREKİYOR
- Önerilen tek satır kabul koşulunu (matrisin tamamı yeşil) sağlamıyor; M45 testinin beklentisi ancak kullanıcı kararıyla (S-P345F-1) BİLİNEN FARK'a alınabilir (ders 40 — kâhin programa uydurulmaz). Önerilen fark: `docs/kanit/2026-12-17/p345f/oneri-a.diff` (1 satır).
- Yeni bölümün P01 ve 2028 iddiaları bugün her kodda kırmızı (doğru beklenti, ders 34); karar sonrası A' / B ise P01 + 2028, C ise N45 ailesi + 2028 açık BİLİNEN FARK listesine sayılarıyla alınmalı. Bu dalın ucunda test dosyası BU HÂLİYLE birleşmez (kırmızı).

## 11. SONRAKİ SÜRÜME
- D (devir açılışının türü / taksit dağılımı) — 2.5.4 önerisi.
- A2 bulgusu: M08 / M34 / M12 (Y1 / Y9 / K1) netleme bloğu olmadan da yeşil; bloğun gerçekten taşıdığı mevcut hücreler M27 / M36 / M45 — matris yorumu (DERS 59) buna göre güncellenebilir (test düzeni).
- Ana matrisin 2028 karşılaştırması yalnız dilim + cari; Taksit Kartları / Nakit Akış / takvim 2028'de karşılaştırılmıyor — S-P345F-2 sınıfı ana matriste de olabilir (DOĞRULANMADI).

## 12. DOĞRULANMADI
- S-P345F-2 sınıfının ana matristeki (parçalı kartlı) hücrelerde 2028 Taksit Kartları / Nakit Akış farkı.
- Hangi K parası türünün müşteride daha yaygın olduğu (kod / belge okunmadı).

## 13. DENENMEYEN
- BİLİNEN FARK hücreleri (N31 / N38 / N39 / N33 / N40–N44) ve 2.5.2 E5 fikstürünün yeniden üretimi — sayıları karara bağlı; DUR.
- Değişen alanın testleri (176 + 41 dosya) ve `test/devir-p4a-yaslandirma-253.test.mjs` iki TZ — kabul edilmiş kod farkı yok.
- t253-p345d kopyasında İstanbul koşusu (UTC'de koşuldu; taban ve öneri A'da UTC = İstanbul).
- Ekran görüntüsü (ekrana dokunan değişiklik yok).

## 14. CI listesine eklenecek
Yok (yeni dosya yok; mevcut test dosyasına bölüm eklendi).

## 15. Kılavuz metni önerisi
Yok (davranış değişmedi).

## 16. DEVİR NEDEN DURDU cümleleri
Devire dokunulmadı; değişen cümle yok.

## 17. Commit listesi
- `fe8a64cd7` P345f: matrise parçasız devir kartı hücreleri; rapor taslağı
- `13bffacf5` Kanıt: P345f — koşular (iki TZ), mutantlar, kaynak tarayan testler
- (bu rapor commit'i)

## 18. Ana oturumun yeniden koşacağı komutlar
```
git worktree add --detach <kopya> <bu dalın ucu>   # ya da t253-p345e + bu test dosyası
cd <kopya> && ln -s /home/user/ofis---y-netimi/node_modules node_modules
TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p345f-ana-taban -- node --test --test-concurrency=1 test/devir-p345e-matris-253.test.mjs
git apply docs/kanit/2026-12-17/p345f/oneri-a.diff && TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p345f-ana-oneri-a -- node --test --test-concurrency=1 test/devir-p345e-matris-253.test.mjs
python3 -I docs/kanit/2026-12-17/p345f/analiz.py <ad>   # P345E_DOKUM=/root/.../dokum/<ad>.json ile koşulduysa
```
Beklenen: taban 19 / 23 (yeni bölümde 4 kırmızı); öneri A 17 / 23 (M45 + P01 + 2028).
Kaynak tarayan beş test: 78 / 78 (UTC).
