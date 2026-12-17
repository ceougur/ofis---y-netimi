# DAR KONTROL P345f — RAPOR (bağımsız; yalnız hata arar)

SÜREN KOŞU: yok (bütün koşular bitti; çıkış kodları `docs/kanit/2026-12-17/dk-p345f/cikti/durum.txt` — hepsi 0).

## SONUÇ (üç cümle) ve HÜKÜM

**HÜKÜM: t253-p345d'ye göre YENİ GERİLEME YOK. YÜKSEK / ORTA YOK.**

1. 72 hücrelik matriste (dk-p345e'nin 53 hücresi + 19 yeni AYIRT EDİCİ hücre), iki saat diliminde (UTC ve Europe/Istanbul — sonuçlar AYNI), t253-p345f'de PARÇASIZ devir kartlı her hücre 2027 ve 2028'de bütün alanlarıyla t253-p345d ile BİREBİR aynı; şüpheli PARÇALI her hücre t253-p345e ile BİREBİR aynı; devirsiz dosya üç kodda da aynı.
2. dk-p345e YÜKSEK-A hücreleri (N45, N47, N48, N49, N53, L03) ve 2.5.2 ile devredilmiş GERÇEK dosyadaki E5 t253-p345f'de devirli = devirsiz (t253-p345e'deki fark kalktı); devirli ≠ devirsiz kalan her hücre t253-p345d'de de (ÇOĞU v2.5.2'de de) fark veriyor (ÖNCEDEN VAR) ya da §B'deki BİLİNEN SINIR'lardan birine giriyor (KARARLA KABUL), sayılar karar metniyle uyumlu.
3. Bulgular yalnız DÜŞÜK / ÖNCEDEN VAR sınıfında (aşağıda): D02 (K yılı içindeki bağlı tahsilat + iade, yeni yılda işlem YOK — ilk devirde Gecikmiş 800 ↔ devirsiz 1.000; v2.5.2'de de), testin BİLİNEN FARK hücrelerinde (P01 / M45) takvim / Geciken Taksitler / WhatsApp karşılaştırmasının hiç yapılmaması (test boşluğu), Q02'de cari listesi gecikmiş kalem sayısı 3 ↔ 2.

## Kapsam ve yöntem
- Ağaç: `t253-p345f` = ef3c373cc (kendi worktree'm). Eski kodlar AYRI worktree'lerde: `/root/destek-ortam/dk-p345f/d` (t253-p345d 18d883ebd), `/e` (t253-p345e dc8ab2e08), `/v252` (v2.5.2 bad65977a); node_modules bağlı; `npm ci` yok.
- Fark (program): `server/lib/obligation-queue.mjs:1187` `if (targets.length && devirParts.length)` (önceden `|| card.payments.some(p => p.line.devirOpening)`). Kodu okudum: parçasız kartta (devirParts boş) `reserve` boş kalır, `:1266` `take` t253-p345d ile aynı, `assemble` yalnız devirParts'lı kartta çalışır → kuyruk yolu t253-p345d ile aynı. t253-p345d..p345f arasındaki öbür program farkları (withDevir parça eşlemesi, plan.mjs eksiz kimlik, receivable-aging KALEM_PIECE_REST) parçasız kartı yalnız parça eşlemesi parçayı ona yazarsa etkiler (Q01 / Q02 sınandı).
- Betikler (programın API'si; sahte saat `config.now` — 05.01.2027 / 05.01.2028; `HUKUK_LICENSE_URL=http://127.0.0.1:9`; devirsiz eş + programın takaslı devri; ikinci devir 31.12.2027 + Dönem Kilidi K2 eşte):
  - `docs/kanit/2026-12-17/dk-p345f/matris.mjs` — dk-p345e `n-matris.mjs` (6fa9ebcca) + yeni hücreler + mobil okumalar (cari listesi, kart listesi / kart özeti); 2028'de bütün alanlar (Taksit Kartları, Geciken, WhatsApp, mobil) karşılaştırılır.
  - `kos.sh` (koşucu; `yuk-kilit.sh` + `timeout`), `karsilastir.py` (hücre hücre f / d / e), `alan.py` (alan düzeyi: f'nin farklı alanları d'de de var mı), `v252a.mjs` / `v252b.mjs` / `v252kos.sh` (2.5.2'nin GERÇEK koduyla devredilmiş dosya; 2027, ikinci devir, Devri Yenile → Geri Al).
- Ham çıktılar: `docs/kanit/2026-12-17/dk-p345f/cikti/` (m2-{f,d,e}-{utc,ist}.json, m2-karsilastir.txt, m2-alan-*.txt, v252a-*.json, v252b-{f,d,e}-*.json, v252m-v252-utc.json, durum.txt).
- Ortam: yük 2,5–3,0 / 4 çekirdek, bellek boş ≥ 5 GB (kullanılabilir 14 GB), disk boş 17 GB.

## NE ARA — madde madde
- (a) DENENDİ — `matris.mjs` hücreleri N45, N47, N48, N49, N53, L03 (iki TZ): t253-p345f devirli = devirsiz, 2027'de hiç fark yok; t253-p345e'de altısı da fark (örn. N45 Gecikmiş devirsiz 1.000 ↔ e devirli 800). f'nin hücresi d'ninkiyle birebir (2027 + 2028). 2.5.2 dosyası E5 (`v252b`, iki TZ): eş [VG 800 · 31–60 1.000], Gecikmiş 1.000; f [800 · 1.000] 1.000 = d; e [1.000 · 800] 800. f'nin bütün 2027 devirli ekranı = d (JSON birebir).
- (b) DENENDİ — Parçasız hücreler (N45–N53, L03, L06, L10, L11, L12, P01, P02, P10–P17, M45, D01, D02): 2027 ve 2028'de f = d bütün alanlarda (dilim, cari bakiye / Gecikmiş, Taksit Kartları, Nakit Akış, takvim, Geciken Taksitler, WhatsApp hedefi, cari listesi, kart listesi), yanıt kodları aynı. Parçalı hücreler (N01–N44, N50, N51, L01, L02, L04, L05, Q03): f = e bütün alanlarda. Karışık cari Q01 / Q02 (aynı caride parçalı kart A + parçasız kart B): B d yolundan, A e yolundan gidiyor; f, d'den ve e'den İYİ (Q01 2027 devirli = devirsiz; Q02'de yalnız cari listesi sayısı — DÜŞÜK-2). dk-p345d Y1 / Y9 / K1 / Y3 hücrelerinin kendisi KOŞULMADI (betikleri okuma yasağında); eşdeğer işlemler N01–N39'da.
- (c) DENENDİ — testin BİLİNEN FARK iddiaları karar metniyle karşılaştırıldı (aşağıda yorum (3)).
- (d) DENENDİ — koşulun okuyucuları: koşul yalnız `queueOnce` içinde (`git grep reserve` / `devirParts`); kuyruğu okuyan modüller (`git grep obligation-queue`): receivable-aging (Alacak Yaşlandırma), accounts (cari kartı, cari listesi = mobil), plans (Taksit Kartları, kart listesi, kart özeti = mobil), invoices, bank/doubtful, devir/plan-reader + devir/plan (ikinci devir), obligation-input. Matriste okunanlar: yaşlandırma (hücre + özet), cari kartı, cari listesi, Taksit Kartları (+ liste + özet), Nakit Akış, takvim, Geciken Taksitler, WhatsApp hedefi, Mizan 120 / 128 / 129, ikinci devir; v252b'de Devri Yenile → Geri Al. Hepsinde parçasız kartta f = d.

## Bulgular

### YÜKSEK / ORTA: YOK.

### DÜŞÜK-1 — ÖNCEDEN VAR (BİLİNEN SINIR adayı): K yılı içinde bağlı tahsilat + Taksit İadesi, yeni yılda işlem yok — ilk devirde Gecikmiş farkı
- Hücre D02 (`matris.mjs`): kart 2.000 (20.11.2026 / 20.01.2027), 2026'da kart 500 bağsız (01.12) + 2. taksite bağlı 300 (02.12) + iade 600 (03.12); şüpheli yok; 2027'de işlem yok.
- Sayılar (05.01.2027; iki TZ aynı): devirsiz dilim [VG 800 · 31–60 1.000], cari Gecikmiş 1.000, taksitler 1. 0 / 1.000 · 2. 200 / 800; devirli [VG 1.000 · 31–60 800], Gecikmiş 800, 1. 200 / 800 · 2. 0 / 1.000; WhatsApp gecikmiş 1.000 ↔ 800; bakiye, rapor Toplam, Mizan aynı. t253-p345d = t253-p345e = t253-p345f = **v2.5.2** (aynı sayılar; `cikti/v252m-v252-utc.json`).
- Kök neden: S-P345F-1'deki ile aynı — devir açılışı K'de kapanmış payı tek tutar (en eski taksitten) yazar, paranın türünü (bağlı tahsilat, iade netleşmesi) tutmaz. Bu turun farkıyla ilgisi yok.
- Sınıf: ÖNCEDEN VAR. §B'nin BİLİNEN SINIR satırı yalnız "yeni yılda bağlı tahsilat + Taksit İadesi / karşılıksız" (P01 / M45) diyor; D02 yeni yılda HİÇ işlem olmadan da görünüyor — aynı kökün başka biçimi. Öneri: 2.5.4 tam çözümüne (açılışı tahsilat türüyle yazmak) ve teslim notunun BİLİNEN SINIRLAR'ına eklensin; yeni tur açtırmaz. 2028'de de aynı mekanizma (D01: 2027'de açılan kartta aynı işlemler, ikinci devirde Nakit Akış / takvim 1.000 + 800 ↔ 800 + 1.000; üç kodda aynı).
- KULLANICIYA SORULMALI (yalnız kayıt için; kod değişikliği önermiyorum): A (ÖNERİ) — S-P345F-1 BİLİNEN SINIR satırının kapsamına "K yılı içinde bağlı tahsilat + iade (yeni yılda işlem olmasa da)" eklenir, tam çözüm 2.5.4. B — Uç durum böyle kalsın (BİLİNEN SINIR) — yazılmadan bırakılır. (Para / kapama kuralı değil; bakiye / Mizan aynı.)

### DÜŞÜK-2 — ÖNCEDEN VAR: karışık caride cari listesi "gecikmiş kalem sayısı"
- Q02 (parçalı A'ya bağlı 400 + iade 400; parçasız B'ye bağlı 300 + iade 600): f'de 2027 bütün ekranlar devirli = devirsiz, yalnız cari listesi (mobil cari listesi aynı uç) `overdueCount` 3 ↔ devirsiz 2 (Gecikmiş tutarı 1.700 aynı). d'de ve e'de de 3 ↔ 2 (d'de ayrıca planRemaining 3.400 ↔ 3.800, e'de Gecikmiş 1.500 ↔ 1.700 — f ikisinden de iyi). Sınıf ÖNCEDEN VAR; şüpheli parça ayrı gecikmiş kalem sayılıyor görünüyor (DOĞRULANMADI: kök neden okunmadı). SONRAKİ SÜRÜME.

### DÜŞÜK-3 — test boşluğu (programı değiştirmez): BİLİNEN FARK hücrelerinde (M45 / P01) takvim, Geciken Taksitler ve WhatsApp hedefi hiç karşılaştırılmıyor
- `test/devir-p345e-matris-253.test.mjs` `hucreFark`: ACIK_FARK'taki hücrede `farklar` yerine `acikFark` çalışıyor; `acikGorunum` yalnız dilim, cari, ilk kartın taksit satırları ve Nakit Akış'ı tutuyor. takvim, Geciken Taksitler, WhatsApp (sıradaki / gecikmiş), Taksit Kartı Ödenen / Kalan bu iki hücrede sessizce dışarıda (ders 34'ün "sessiz atlama yok" ilkesine aykırı biçim).
- Programda bunlar da farklı ama t253-p345d ile AYNI (P01 2027: takvim 1.000 ↔ devirsiz 800, Geciken Taksitler 1. taksit Ödenen 0 ↔ 200, WhatsApp gecikmiş 1.000 ↔ 800 — f = d = v2.5.2). Yani gizlenen bir GERİLEME yok; ama bu hücrelerde bu ekranlar ileride değişse test yakalamaz. SONRAKİ SÜRÜME (test düzeni; 20.11 kuralı).

## BAŞ MİMAR YORUMLARI — değerlendirme
- (1) UYUYOR. Parçasız kartta her sınanan işlem / sırada (bağlı / bağsız tahsilat, iade, kısmi ve fazla iade, iadenin silinmesi P10, aynı gün iki bağlı + iade P11 (ders 31), iade önce P12, bağlı çek 1. / 2. taksit karşılıksız P13 / N48 / N49, taksit bölme P14, taksit silme P15, bağlı tahsilatın düzenlenmesi P16, Dönem Kilidi altında / üstünde L03 / L06 / L10 / L11 / L12, ikinci devir) f = d; parçalı kartta f = e (N01–N44, Q03). Eşitliği bozan tek durum karışık cari (Q01 / Q02) — beklenen bileşim (kart başına koşul), f iki koddan da iyi. Kart SİLME ve Devri Yenile'nin bu matrisle birlikte koşusu denenmedi (DENENMEYEN).
- (2) UYUYOR. L10 (parçasız, kilitli 03.01'e bağlı 300; kilitten sonra iade 600, kilitli bağlı düzenle / sil, kilitli güne tahsilat / iade): kilitten sonraki iade 600 → 200 (kabul); düzenle / sil / kilitli güne tahsilat / iade → 409 + Türkçe kilit cümlesi ("Bu taksit hareketi 03.01.2027 tarihli; 03.01.2027 ve öncesi kapatılmış (kilitli) dönemdir…"); devirsiz ve devirli dosyada, f / d / e'de yanıt kodları ve gövdeler aynı; Dönem Kilidi 03.01.2027 iki dosyada 200; ekranlar f = d. L11 (K'de bağlı + kilit) f = d (P01 sınıfı fark — KARARLA KABUL). L12 (iki bağlı kilitli + iade 700) f = d, devirli = devirsiz.
- (3) KISMEN. ACIK_FARK sayıları karar metniyle uyumlu (P01 Gecikmiş devirli 1.000 ↔ 800; M45 800 ↔ 400; bakiye ve Mizan aynı; rapor Toplam aynı). Kararın adıyla saymadığı ama "t253-p345d'deki hâl" ile kapsanan farklar: rapor özetinde **Toplam Gecikmiş** +400 (ana) / +200 (parçasız) — dilim farkının sonucu, test bunu AÇIKÇA sayıyla tutuyor (sessiz değil); 2027'de Taksit Kartları ve Nakit Akış satırları — test açıkça tutuyor; takvim / Geciken / WhatsApp — test HİÇ bakmıyor (DÜŞÜK-3). 2028 iddiası (KODLAR_2028 = L03, N45, N47, N48, N49, N53; izinli: Taksit Kartları, Nakit Akış, takvim, Geciken Taksitler, WhatsApp sıradaki / gecikmiş): karar metni S-P345F-2'de yalnız "Taksit Kartları / takvim / Nakit Akış" diyor; testin izin listesi ayrıca Geciken Taksitler ve WhatsApp'ı kapsıyor. Programda 2028'de bu hücrelerde WhatsApp "sıradaki taksit tutarı" farklı (N45 1.000 ↔ 800; N53 800 ↔ 500), WhatsApp gecikmiş TOPLAMI aynı (N45 1.800), cari Gecikmiş / dilim / rapor toplamı / Mizan aynı (test bunları sıkı tutuyor). Bu fark f = d = e (ÖNCEDEN VAR) — gerileme değil; ama "Geciken Taksitler" ve "WhatsApp sıradaki taksit" kararın metninde yok → kullanıcıya gösterilecek BİLİNEN SINIR satırına bu iki ekran adıyla eklenmeli (öneri; DÜŞÜK). 2028'de cari kartı Gecikmiş'i, rapor Toplam'ı ve Mizan'ı sessizce kabul eden iddia YOK.
- (4) UYUYOR. Devirsiz dosyanın bütün hücreleri (72 hücre × 2027 / 2028 × iki TZ) f / d / e'de birebir aynı; devirli dosyada devir satırı olmayan cari D01 (kart 2027'de açıldı) 2027'de devirli = devirsiz, f = d = e.
- (5) KISMEN DENENDİ. Mobil (cari listesi ve kart listesi / özeti — mobil uçlar bunlara yönlenir), WhatsApp hedefi, ikinci devir (devir planı kuyruğu okur) parçasız kartta f = d. Ekstre, Cari Mizanı ve Devir Raporu bu betikte okunmadı (DENENMEYEN; Ekstre / Cari Mizanı defter satırından okur — kuyruğa bağlı değil diye düşünüyorum, DOĞRULANMADI).

## KARARLA KABUL — sayıların karar metniyle uyumu
- P01 (K'de 1. taksite bağlı 500; yeni yıl 2. taksite bağlı 300 + iade 600): devirsiz [1.000 · 0 · 800], Gecikmiş 800; devirli [800 · 0 · 1.000], Gecikmiş 1.000 — §B "P01 1.000 ↔ 800" ✔; f = d = v2.5.2.
- M45 sınıfı (benim hücrem — şüphesiz cari, K'de cari tahsilatı 500, yeni yıl bağlı 300 + iade 300): Gecikmiş devirsiz 500 ↔ devirli 800, bakiye 1.500 aynı; f = d = v2.5.2 (testin M45'i şüpheli 600'lü caride 400 ↔ 800 — §B ile aynı sınıf).
- P02 (K'de bağlı 500; 2. taksite bağlı çek 400 karşılıksız): Gecikmiş 500 ↔ 900; L11 (K'de bağlı + kilit): 600 ↔ 700 — P01 sınıfı; f = d.
- N43 2027 Nakit Akış / takvim (iki kart, kart B taksiti silinir): §B BİLİNEN SINIR (3) "taksit silme … Nakit Akış günü" ✔; f = e.
- 2.5.2 dosyası (v252b): 2027 E1–E4, E6, E7 devirli ≠ eş (Faturasız 8.000; BAŞ MİMAR KARARI eksiz satır faturasız) f = d = e; 2028 Faturasız f 8.000 (= kendi 2027'si; S-P345D-1 = A "ikinci devir yılın kendi ekranlarını izler", YÜKSEK-3) ↔ d 2.400 (eski hata); f = e. İkinci devir durmadı (durdurur boş); Devri Yenile 200 → done, Geri Al done, durdurma cümlesi yok (iki TZ, üç kod).

## ÖNCEDEN VAR — kalanlar (sayılarla; yeni tur açtırmaz)
- f'de 2027 devirli ≠ devirsiz hücreleri: L04, N01, N06, N20, N31, N35, N36, N38, N39, N40, N41, N42, N44, N50 (parçalı; f = e; hepsi d'de de fark) + P01, P02, M45, L11 (KARARLA KABUL) + N43 (KARARLA KABUL) + D02 (DÜŞÜK-1) + Q02 (DÜŞÜK-2). f'nin fark kümesi d'ninkinin ALT kümesi (d: 41 hücre, f: 21); alan düzeyinde yalnız N43 (2027) ve N20 / N43 (2028) d'de olmayan alanda (Nakit Akış / takvim — aynı gün 200 + 500 / 200 + 300 iki satır, toplam aynı; d'de aynı hücrede dilim farkı vardı) → §B (3) sınıfı, f = e.
- 2028 (ikinci devir): f'nin fark hücreleri d'ninkinin alt kümesi; parçasız N45 ailesi, P10–P17, D01, D02, L10, L12: Taksit Kartları / Nakit Akış / takvim / Geciken / WhatsApp sıradaki taksit farkı, cari Gecikmiş / dilim / Mizan aynı — f = d = e (S-P345F-2). P01 / M45 / N52 2028: yalnız kart listesinde brüt `paidIn` / `paidOut` (800 / 600 ↔ 200 / 0; net Ödenen aynı) — devir brütü netler; f = d.
- Alacak Yaşlandırma özeti (bütün matris, devirli − devirsiz): 2027 f: Toplam Gecikmiş +1.300, Faturasız +600 (N31 / N38 / N39 200'er — §B BİLİNEN SINIR (1) YÜKSEK-C) · d: +7.400, Faturasız +10.300 · e: −3.700, +600; 2028 f: yalnız 1–30 +200 / 90+ −200 (N33 — §B (2) ORTA-D, d'de de) · d: 1–30 +4.200, Faturasız +11.750. Toplam satırı üç kodda aynı; Mizan 120 / 128 / 129 2027 ve 2028'de AYNI (üç kod, iki TZ). Taksit Kartları değişmezi (Tutar = Ödenen + Kalan + İade) f'de yalnız N11, N35'te bozuk — d'de de (d'de 13 hücre).

## DOĞRULANMADI
- `obligation-queue.mjs:1126` `devirParts` süzülmüş liste (`target` bulunamayan satır atılır): `card.devirParts` dolu ama hedefi bulunamayan kartta e bloğa girer, f girmez. Bunu üreten bir işlem bulamadım (şüpheli parça satırı her zaman kalem olarak kuyrukta); kuşku, bulgu değil.
- DÜŞÜK-2'nin kök nedeni (şüpheli parçanın gecikmiş kalem sayısına ayrı girmesi) okunmadı.

## DENENMEYEN
- Devir kartının tamamen SİLİNMESİ (kart silme) ve kart silindikten sonra parçanın başka karta düşmesi (withDevir "tek boş kartlı" eşleme): matriste yok (yalnız taksit silme P15 / N17 / N21 / N43).
- dk-p345d'nin Y1 / Y9 / K1 / Y3 hücreleri (betikleri okuma yasağında) — eşdeğerleri N01–N39.
- Devri Yenile ve Geri Al yalnız 2.5.2 dosyasında (v252b); matristeki parçasız hücrelerle Devri Yenile koşulmadı.
- Ekstre, Cari Mizanı, Devir Raporu ekranları; ekran (tarayıcı) yürüyüşü yok — yalnız API.
- Tam `npm test`, kâhin, mutabakat / güvenilirlik, e2e, farkın kendi testi (görev gereği ana oturumda).
- İki şirket, yedek geri yükleme, yarıda kesilme.

## SONRAKİ SÜRÜME (20.11 kuralı)
- DÜŞÜK-1 (D02 / D01 biçimi) — 2.5.4 tam çözümüne (açılışı tahsilat türüyle yazmak) ve BİLİNEN SINIRLAR'a.
- DÜŞÜK-2 (karışık caride gecikmiş kalem sayısı 3 ↔ 2).
- DÜŞÜK-3 (testin BİLİNEN FARK hücrelerinde takvim / Geciken / WhatsApp karşılaştırması; S-P345F-2 satırına "Geciken Taksitler" ve "WhatsApp sıradaki taksit" adlarının eklenmesi).

## Okunan dosyalar
CLAUDE.md (oturum yüklemesi), docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/2.5.3-DEVAM/dk-p345f-istem.txt, docs/devir/2.5.3-DEVAM/dk-p345f-girdi.md, `git diff t253-p345e..t253-p345f` (program + test), `git diff t253-p345d..t253-p345f -- server client`, server/lib/obligation-queue.mjs (withDevir, queueOnce'un ilgili bölümleri, itemByKey), server/routes/plans.mjs (liste ucu 633–639), server/lib/mobile.mjs (uç eşlemesi 80–100), test/devir-p345e-matris-253.test.mjs (fark bölümleri), dk-p345e betikleri `git show 6fa9ebcca:docs/kanit/2026-12-17/dk-p345e/{n-matris.mjs,v252a.mjs,v252b.mjs,kos.sh}`, test/fixtures içe aktarımları (yalnız dışa aktarılan adlar), `git grep` çıktıları.

## Yedek dalı
`git ls-remote origin claude/ajan-253-dk-p345f` → e0913e4c0 (rapor + betikler + ham çıktılar); bu satırın commit'i de aynı dala gönderildi.
