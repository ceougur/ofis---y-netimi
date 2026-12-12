# DZ1 — 2.5.3 Dalga 0 TEK DÜZELTME TURU (P3a alanı) — RAPOR

ANA YANIT HAZIR: bb61ce118 (06:02 UTC) — kod 60392b2b9 (M1–M4 düzeltme + testler) + bb61ce118 (testte M2 iddiası ayrı); eski kod kırmızısı ve yeni kod yeşili (iki TZ) e952d2af8 ve ec48e2269 ile docs/kanit/2026-12-12/dz1-*. Son kod commit'i 22836a51a (yalnız e2e'ye ekran görüntüsü adımı).

SÜREN KOŞU: yok (bütün koşular bitti; sonuçlar aşağıda).

Ortam: başta yük 3,8 / 4 çekirdek; ilk parti başlarken yük 7,2 (öbür ajanlar) — kural 'tek seferlik bekle': ilk partide beklenmeden başlatıldı (hata benim), ikinci partiden önce bir kez 4 dk beklendi (yük 5,5'te kaldı, başlatıldı). Bellek grubu boşluğu 13.081 MB, disk boş 28 GB. e2e kırmızısı gecikmeyle ZORLA üretildiği için sonuç yükten bağımsız.

## Değişen gözlenebilir davranışlar (önce → sonra)
1. M1 — Yıl Sonu Devri › Ön İzleme adımı, Denetle (önceki Denetle son denetimde durmuşken ikinci Denetle tamam biter): ÖNCE ekran 'Denetim Tamam' kutusunu ESKİ ön izlemeyle çiziyordu → tazeleme yanıtı gelene dek rapor kutusunda eski 'Devir Denetimi Tutmadı' nedeni ve Özet 'Devri Durduran Neden: 1' görünüyordu (2,5 sn gecikmeyle: 'Denetim Tamam' çizimi 2, eski nedenle birlikte 1). SONRA ön izleme ÖNCE tazelenir, ekran SONRA çizilir (tazeleme sürerken 'Denetle sürüyor' kalır) → 'Denetim Tamam' çizimi 1, eski nedenle birlikte 0; rapor 'Devri Durduran Neden: Yok'. Tazeleme okunamazsa (program yeniden başladı) tamam biten denetimden sonra eski durma nedeni yerelde düşer (sunucu her yeni denemenin başında o nedenleri zaten siler). Sayı değişmez.
2. M2 — 2.5.2 ile yapılmış devrin SAKLI Devir Raporu (Yıl Sonu Devri › Devir Raporu ekranı, PDF, Excel; arşiv şeridindeki 'Devir Raporu'): ÖNCE 'Hareketler' Kod sütununda 32 iç tablo adı (account_entries, cash_entries …; PDF'te de) → SONRA 0; Türkçe adlar (Cari Hareketleri, Kasa Hareketleri, Silinenler …) yeni raporların kullandığı TEK eşleme tablosundan (report.mjs TABLE_NAMES / tableName). Saklı dosya DEĞİŞMEZ (okuma anında çevrilir; sha256 aynı kaldı — testte). Satır sayısı (80), sırası ve Kod dışındaki her hücre BİREBİR. 'Listeler'in bağ satırlarındaki iç tablo adı da aynı eşlemeyle çevrilir (bu veride bağ satırı yok — yalnız saf işlev testinde; 2.5.2 kaynağındaki biçimle).
3. M3 — Devri Geri Al penceresi 'Dönülecek Yedek': ÖNCE '12.12.2026 06:00 — Devir Öncesi Yedek (2026)' (kişi yok) → SONRA '12.12.2026 06:00 — Devir Öncesi Yedek (2026) · Ofis yöneticisi'. Kişi sunucu yanıtının YAPILANDIRILMIŞ yeni alanından (geri-al/on-bilgi → yedek.alan = yedek bildirgesinin createdBy.name'i); başlık metni ayrıştırılmaz (K3). Okunur ad ve saat P3a B 223 biçiminde; saat bu bilgisayarın saat dilimiyle (UTC 06:13 / İstanbul 09:13 — Geri Al betiği SONRA çıktısı). Ad tanınmazsa sunucunun başlığı gösterilir (kişi zaten içinde, iki kez yazılmaz).
4. M4 — Devir Raporu 'Modüller' stok satırının Kod hücresi, Stok Kodu olmayan ürün: ÖNCE 'Stok · stock-57a62980-…' → SONRA 'Stok' (yeni raporda ve saklı raporda; ekran = PDF = Excel). Kodlu ürün aynen 'Stok · DZ1-KOD'. K2 uygulaması: programın öbür stok raporlarında (Stok Durumu, Stok Listesi / Excel, Dönem Stok Değeri — server/routes/report-center.mjs, stock.mjs okundu) kodsuz ürünün 'Stok Kodu' hücresi BOŞ, ürün adı yan sütunda → Devir Raporu'nda Kod 'Stok' (kodun boş hâli; Kasa / Taksit Kartı satırları gibi), ürün adı zaten Ad sütununda ('Devir Ürünü Bir — 7 Adet'). Saklı raporda da aynı (veri tabanı araması yok). (Kullanıcı ürün adını Kod hücresinde de görmek isterse tek satırlık değişiklik — BAŞ MİMAR'ın değerlendirmesine.)
- DEVİR NEDEN DURDU cümleleri: hiçbiri değişmedi (yalnız çizim sırası, Kod hücreleri ve Geri Al satırı).

## Değişen dosyalar
- client/assets/hof-devir.js — deneYokla (tazele → çiz), onizlemeTazele (çizmez; tamam bitişte okunamazsa eski durma nedeni düşer), isiYokla (tazeleme sonra çizer), D5.geriAlYedekMetni (saf blok), Geri Al penceresi bu işlevi kullanır.
- server/lib/devir/report.mjs — stockCode, readableStoredReport (saklı raporu okurken çevirir), stok satırı stockCode ile.
- server/routes/devir.mjs — appliedReportOf saklı raporu readableStoredReport'tan geçirir (/rapor, rapor.pdf, rapor.xlsx); geri-al/on-bilgi yedek.alan.
- test/devir-dz1-253.test.mjs (YENİ), test/fixtures/devir-dz1-252-sakli-rapor.json (YENİ; 2.5.2'nin GERÇEK çıktısı, bayt bayt), test/e2e/senaryo-p3a-devir-253.mjs (M1 zorla kırmızı + koşulla bekleme, M3 kişi + ders 57 stil, 01b ekran görüntüsü).
- devir-backups.mjs DEĞİŞMEDİ (createdBy zaten listede vardı). Yasak dosyalara dokunulmadı.

## Madde tablosu
| Madde (B / D) | Yapılan | Test | Durum |
|---|---|---|---|
| M1 P3A-YU-1 (D BM-253-D0-R) | denetim bitince ön izleme önce tazelenir, sonra çizilir | e2e senaryo-p3a-devir-253: 'Denetim Tamam' görünürken eski neden hiç görünmez (MutationObserver; ön izleme GET'i test içinden 2,5 sn geciktirilir — K5); 'eski neden kalktı' koşulla | yeni iki TZ 29/29; eski iki TZ kırmızı (beklenen neden) |
| M2 DKB DÜŞÜK-1 (B 211 (2) kalanı; K1) | saklı rapor okunurken TABLE_NAMES ile çevrilir; dosya aynen | devir-dz1-253 (2.5.2 gerçek saklı raporu → /rapor, PDF, Excel; satır / hücre birebir; sha aynı) + saf işlev | yeni iki TZ 5/5; eski iki TZ 0/5 |
| M3 DKB DÜŞÜK-2 (K3) | on-bilgi yedek.alan + D5.geriAlYedekMetni | devir-dz1-253 M3 (iki TZ, saat TZ'ye göre) + e2e tam metin eşitliği + ders 57 | yeşil / eski kırmızı |
| M4 DKB DÜŞÜK-3 (K2) | kodsuz ürünün Kod 'Stok' (yeni + saklı) | devir-dz1-253 M4 (kodlu + kodsuz iki ürün; ekran / PDF / Excel) + saklı rapor testi | yeşil / eski kırmızı |

## Eski kodda kırmızı (t253-d3b, AYRI kopya git worktree; yalnız YENİ test dosyası + fikstür) ve yeni kodda yeşil — iki TZ
- Birim (dz1-birim-eski-UTC / -Europe-Istanbul): 0/5 geçti; NEDENLER (ileti okundu): (1) 'saklı rapor: Hareketler Kod sütunu Türkçe (yeni raporla aynı eşleme)' (gelen iç adlar); (2) report.readableStoredReport is not a function; (3) 'Modüller stok satırları' (gelen 'Stok · stock-…'); (4) 'ön bilgi: yedeği alan kişi yapılandırılmış alanda' (gelen undefined); (5) D5.geriAlYedekMetni is not a function.
- Birim yeni (dz1-birim-yeni-UTC / -Europe-Istanbul): 5/5.
- e2e eski (DEPO=t253-d3b, aynı gecikme; dz1-e2e-eski / eski2 iki TZ): 27/29 — "✗ 'Denetim Tamam' görünürken eski 'Devir Denetimi Tutmadı' nedeni hiç görünmez (Denetim Tamam çizimi 2, eski nedenle birlikte 1; görülen: “…Devri Durduran NedenlerDevir Denetimi TutmadıNe Oldu: Devrin hazırladığı arşiv ve yen…”)" ve "✗ Geri Al: yedeği alan kişi görünür (“12.12.2026 06:00 — Devir Öncesi Yedek (2026)” = “… · ?”)".
- e2e yeni (dz1-e2e-yeni / yeni2 / yeni3 iki TZ): 29/29 ('Denetim Tamam çizimi 1, eski nedenle birlikte 0').
- Değişen alan + kaynak tarayıcılar (ders 58; dz1-alan-UTC): devir-p3a-rapor-253, devir-d5-saf, devir-d5t2-saf, devir-d5t3-saf, devir-d3-ileti, son-mm1-ileti, lisans-servisi-izolasyonu, platform-tasinabilirlik, yazim-duzeni, ci-kapi-listesi, kanit-araci → 298/298. devir-p3a-rapor-253 İstanbul 8/8.

## Kabul koşullarının sayıları
- Saklı rapor betiği (girdi §4, eski kök 2.5.2 = t253-taban): ÖNCE (yeni kök t253-d3b) 'iç tablo adı sayısı: 32', PDF'te 'account_entries' true (dz1-sakli-rapor-once-UTC.out); SONRA (yeni kök DZ1) 'iç tablo adı sayısı: 0 []', PDF'te false, Türkçe adlar (dz1-ham-sakli-rapor-sonra-UTC.out). Çıkış 0 / 0.
- Saklı raporun EKRANI (sakli-ekran betiği; aynı 2.5.2 verisi): eski kod 32 iç ad + 1 'stock-'; yeni kod 0 + 0; satır 81 = 81 (başlık dahil).
- Geri Al betiği (girdi §4, asıl): ÖNCE ve SONRA ikisi de 'yeni pencerede: false' — asıl betik t253-d3b'nin pencere ifadesini KENDİ İÇİNDE yeniden kurduğu için DZ1'den sonra pencerenin çağırdığı işlevi görmez (betik değişmeden bırakıldı). Bu yüzden eşi geri-al-dz1.mjs (pencerenin GERÇEK ifadesini kökten okur) koşuldu: ÖNCE UTC / İstanbul 'alan alanı: null | pencerede: false', SONRA 'alan alanı: "Ofis yöneticisi" | pencerede: true | saat (yerel) başlıkla aynı: true' (UTC 06:13, İstanbul 09:13).
- Eşdeğerlik (aynı veri: basicScenario + kodlu ürün; ön izlemenin Devir Raporu; t253-d3b ↔ DZ1): satır 81 = 81, tutar hücresi farkı 0, özet aynı, TEK fark kodsuz ürünün Kod hücresi 'Stok · stock-b2d7…' → 'Stok' (dz1-ham-esdeger-karsilastirma.out). Not: stok satırlarının SIRASI ürün kimliğine (rastgele UUID) bağlı — iki koşu arasında yer değiştirebiliyor (ilk karşılaştırma bu yüzden 'fark' verdi; satırlar ürün adıyla eşlenerek karşılaştırıldı; önceden de böyle — SONRAKİ SÜRÜME).
- M4 yeni rapor: 'Stok · DZ1-KOD' / Kodlu Ürün / 100,00 TL ve 'Stok' / Kodsuz Ürün / 210,00 TL; PDF'te 'DZ1-KOD' var, 'stock-' yok; Excel stok Kod hücreleri ['Stok', 'Stok · DZ1-KOD'].

## DERS 59 TABLOSU
| Test | Beklenen | Ayırt ettiği yanlış yollar | Ayırt edemediği |
|---|---|---|---|
| e2e 'Denetim Tamam' anında eski neden | birlikte 0, tamam ≥ 1, gecikme isteği ≥ 1 | tazelemeden önce çizen kod (t253-d3b, mutant MA); tazelemeyi hiç yapmayan kod ('kalktı' adımı) | gecikmesiz yarış (bu yüzden zorla gecikme) |
| saklı rapor Hareketler Kod | 32 kodun her biri = tableName(kod) | çevirmeyen (d3b, MB); ayrı liste kullanan; yalnız ekranı çeviren (MC — PDF iddiası) | — |
| saklı rapor satır / hücre | 80 satır, Kod dışı hücreler birebir, sha aynı | satır ekleyen / silen, tutara dokunan, dosyayı yeniden yazan | — |
| M4 iki ürün | kodlu 'Stok · DZ1-KOD' 100,00; kodsuz 'Stok' 210,00 | iç kimliği yazan; kodluyu da 'Stok'a indiren; tutarları karıştıran (100 ≠ 210) | — |
| M3 metin | '<yerel saat> — Devir Öncesi Yedek (2026) · <alan>' TAM; İstanbul = UTC + 3 | kişiyi düşüren (d3b); saati sunucu TZ'siyle yazan (iki TZ farklı); kişiyi iki kez yazan | sunucu ve istemci aynı makinede (gerçek ağda farklı TZ — DOĞRULANMADI, ders 14) |

## Mutant tablosu (ayrı kopyada; dz1-kos-mutant.log)
| Mutant | Öldüren test | İleti |
|---|---|---|
| MA — M1 'tazelemeyi beklemeden çiz' (önce çiz, sonra tazele) | e2e senaryo-p3a-devir-253 (28/29) | 'Denetim Tamam' görünürken eski 'Devir Denetimi Tutmadı' nedeni hiç görünmez (… eski nedenle birlikte 1 …) |
| MB — M2 'çeviriyi yalnız yeni raporda yap' (okuma çevirisi yok) | devir-dz1-253 (4/5) | saklı rapor: Hareketler Kod sütunu Türkçe (yeni raporla aynı eşleme) |
| MC — M2 yalnız ekran (/rapor) çevrilir, PDF / Excel dosyadan | devir-dz1-253 (4/5) | PDF'te iç ad: account_entries |

## KOMŞU LİSTESİ (ana oturum koşacak; `git grep -l -E "<desen>" -- test`)
- report.mjs (`devir/report\.mjs|devirReport\b|tableName|TABLE_NAMES|withStopReasons`): test/devir-d3-ileti.test.mjs, test/devir-d3-mutasyon.mjs, test/devir-d4a9-kdv-ileti.test.mjs, test/devir-p3a-rapor-253.test.mjs, test/devir-dz1-253.test.mjs.
- saklı rapor uçları (`/api/admin/devir/rapor`): test/devir-d4c2-d5-girdileri.test.mjs, test/e2e/senaryo-d5t2-v251.mjs, senaryo-d5t2-yenile.mjs, senaryo-d5t3-001.mjs, senaryo-d5t3-v251.mjs, senaryo-ktapos-devir-252.mjs, senaryo-p3a-devir-253.mjs.
- geri-al/on-bilgi: test/devir-d4c2-yenile.test.mjs, test/fixtures/devir-d4c1-ortak.mjs (kullanan devir-d4c1-*), test/devir-d4c1-hiz-olcum.mjs, test/fixtures/d4c3-hiz-olcum.mjs, e2e senaryo-d5t2-v251 / -yenile.
- hof-devir.js (`hof-devir\.js|D5-SAF|data-devir-dene|data-devir-yedek-baslik`): test/devir-d5-saf, d5t2-saf, d5t3-saf, son-mm1-ileti, e2e senaryo-d5-devir-252, senaryo-kta2-ileti-252 (+ yukarıdaki d5t2 e2e'leri).
- Para çekirdeğine dokunulmadı (mutabakat / güvenilirlik zorunlu komşu değil — ders 60 koşulu yok); şema / yedek yazımı değişmedi (yalnız okuma yanıtına alan).

## Ekran görüntüleri (bakıldı)
docs/kanit/2026-12-12/dz1-ekran/: yeni-UTC-01b-masaustu-denetim-tamam.png ('Devri Durduran Neden: Yok'), yeni-UTC-07-masaustu-geri-al.png ve yeni-Istanbul-07 (kişi satırda; değer iki satıra kırılıyor, komşu 'Devir Anı' ile aynı punto), yeni-UTC-08-390-geri-al.png (390 px taşma yok), eski-UTC-07-masaustu-geri-al.png (önce, kişi yok), sakli-rapor-252-eski-kod-UTC.png / sakli-rapor-252-yeni-kod-UTC.png (2.5.2 saklı raporu: önce iç adlar + 'Stok · stock-…', sonra Türkçe + 'Stok'). Ders 57: 'Dönülecek Yedek' değeri komşu 'Şirket' ile aynı aile / punto (DM Sans 14px — e2e'de hesaplanmış stil denetimi).

## KULLANICIYA SORULMALI
- Yok (para / kapama / defter kuralı yok).

## BAŞ MİMAR KARARI GEREKİYOR
- (Değerlendirme için) K2'nin uygulaması: kodsuz ürünün Kod hücresi 'Stok' (öbür stok raporlarındaki boş Stok Kodu gösterimine karşılık; ad Ad sütununda). K2'nin ikinci dalı (ürün adı) istenirse stockCode tek satır; saklı raporda ad ' — ' öncesinden alınır.

## SONRAKİ SÜRÜME
- Devir Raporu 'Modüller' stok satırlarının sırası ürün kimliğine (rastgele UUID) göre — kullanıcıya rastgele sıra görünür; Stok Kodu / ad sırası önerisi (önceden de böyle; sayı aynı).
- 2.5.2 saklı raporlarında Hareketler satırları iç ada göre sıralı; çeviriden sonra Türkçe adlar alfabetik görünmüyor (K1: satır sırası aynen — BİLİNEN SINIR).
- Asıl Geri Al betiği (geri-al-yedek-adi.mjs) pencere ifadesini kendi içinde kurduğundan DZ1'den sonra 'false' der; betik eşi geri-al-dz1.mjs kanıtta.
- e2e 01b ekran görüntüsünde 'Denetim Tamam' kutusu üst çubuğun altında kalıyor (rapor görünüyor) — test düzeni.

## DOĞRULANMADI
- Windows (yeni birim test dosyası geçici klasörde bir dosyanın üzerine yazar — ders 48; CI Windows'ta ana oturum okur).
- Sunucu ve tarayıcının farklı saat diliminde olduğu gerçek kurulum (ders 14).

## DENENMEYEN
- Tam npm test, e2e yığını, komşu taraması, kâhin, hız ölçümü (ana oturum / CI — görev metni). Devri Başlat'ın durduğu yolda (isiYokla) tazeleme sırası ekranda ayrıca denenmedi (sonuç ekranı çizilir; ön izleme ekranına dönülünce tazelenmiş hâl).

## CI listesine eklenecek
- test/e2e/senaryo-p3a-devir-253.mjs (K6 — ana oturum ekler). ci-kapi-listesi testi bu turda yeşil (298/298 içinde).

## Kılavuz metni önerisi
- "Devri Geri Al penceresinde 'Dönülecek Yedek' satırı, dönülecek yedeğin alındığı gün ve saati (bu bilgisayarın saatiyle) ve yedeği alan kişiyi gösterir."
- "Eski sürümle yapılmış devrin Devir Raporu da açılırken kayıt türleri Türkçe adlarıyla gösterilir; rapordaki sayılar değişmez."

## Commit listesi (taban t253-d3b = 42982336d)
60392b2b9 kod + testler · bb61ce118 test (M2 iddiası ayrı) · e952d2af8 Kanıt ilk parti + taslak · 22836a51a e2e 01b görüntüsü · ec48e2269 Kanıt ikinci parti · (bu rapor commit'i)

## Ana oturumun yeniden koşacağı komutlar
- `TZ=UTC node --disable-warning=ExperimentalWarning --test test/devir-dz1-253.test.mjs` (ve TZ=Europe/Istanbul) — 5/5.
- `TZ=UTC LANG=tr_TR.UTF-8 node test/e2e/senaryo-p3a-devir-253.mjs` (ve İstanbul) — 29/29; eski kod: `DEPO=<t253-d3b kopyası>` aynı komut → 27/29 (iki beklenen kırmızı).
- Eski kod birim kırmızısı: t253-d3b kopyasına yalnız test/devir-dz1-253.test.mjs + test/fixtures/devir-dz1-252-sakli-rapor.json → 0/5.
- Betikler: docs/kanit/2026-12-12/dz1-betik-*.txt (eski-rapor-tablo-adi, geri-al-yedek-adi, geri-al-dz1, esdeger + karsilastir, sakli-ekran, mutant + kos-mutant, kos-cekirdek, kos-2).
