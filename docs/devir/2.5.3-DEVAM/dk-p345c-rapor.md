# DAR KONTROL P345c — RAPOR

SÜREN KOŞU: yok. Bütün koşular bitti (senaryo-1…5; yeni t253-p345c ve eski t253-p345b, ikisi de TZ=UTC ve TZ=Europe/Istanbul; iki saat diliminde sonuçlar aynı).

## SONUÇ (üç cümle)
Konu 1 (eşit vadede parça önce) karar metnine uyuyor: denenen her veride (kısmen şüpheli taksit, aynı vadeli iki kart, parçadan erken vadeli şüphesiz fatura, Dönem Kilidi, 2.5.2 ile devredilmiş dosya, ikinci devrin ön izlemesi) devirli dosya devirsiz dosyayla aynı ya da eskisinden daha yakın; gerileme yok. Konu 2'de (karta gelen taksit tahsilatı önce şüpheli parçayı kapatır) YÜKSEK bir GERİLEME var: parça karta yalnız vadeyle eşleniyor, bu yüzden aynı vadeli bir FATURANIN şüpheli parçası karta yazılıyor ve karta gelen tahsilat faturanın 128 payını kapatıyor (YÜKSEK-1: cari kartında Gecikmiş 400 yerine 0, yaşlandırma dilimleri yer değiştiriyor, Taksit Kartları'nda tahsilat görünmüyor; eski kodda bu veri devirsizle aynıydı). Ayrıca "Hangi Taksite" bağlı tahsilat kararı eksik uygulanıyor (YÜKSEK-2; gerileme değil, eski kod daha da kötüydü), parçanın şüphesiz kalanı için önceden de var olan bir görünüm sınıfı (ORTA-1) ve Taksit Kartları görünümü için bir kural sorusu (ORTA-2, KULLANICIYA SORULMALI) var.

Fark: `git diff t253-p345b..t253-p345c -- . ':!docs' ':!test/bagimsiz'` (server/lib/obligation-queue.mjs, test/devir-p4a-yaslandirma-253.test.mjs). Kod t253-p345c = d9d8a93c7; eski kod t253-p345b = e2689048a (ayrı worktree /root/destek-ortam/dk-p345c/eski); 2.5.2 = v2.5.2 (bad65977a, /root/destek-ortam/dk-p345c/v252). Bütün betikler programın kendi API'sini kullanıyor (HUKUK_LICENSE_URL=http://127.0.0.1:9; sahte saat 05.01.2027 10:00 +03; devirsiz dosya + programın takaslı devriyle kurulan devirli dosya — test/fixtures devirliKur; devirsizde Dönem Kilidi K = 31.12.2026). Betikler ve ham çıktılar: docs/kanit/2026-12-17/dk-p345c/ (senaryo-N.mjs, sN-{yeni,eski}-{utc,ist}.json; özet aracı ozet.py).

## BULGU YÜKSEK-1 (GERİLEME) — konu 2, madde (a) / (c): karta gelen taksit tahsilatı BAŞKA kalemin (faturanın) şüpheli parçasını kapatıyor

- Dosya:satır: server/lib/obligation-queue.mjs:257-282 (withDevir (2b): `…:<n>k` parçası karta YALNIZ VADEYLE eşleniyor (`kalemParts.get(piece.vade)`); parçanın hangi kalemin payı olduğu — kartın taksiti mi, bir fatura mı — okunmuyor; kartın tutulmayan payına K'de BAĞSIZ parayla kapanmış pay da giriyor) + :1129-1135 (bağsız tahsilat bütün devirParts'a gidiyor).
- Betik: docs/kanit/2026-12-17/dk-p345c/senaryo-1.mjs, cari R9; çıktı s1-{yeni,eski}-{utc,ist}.json. İkinci devir etkisi: senaryo-4.mjs cari W3; çıktı s4-*.json.
- Veri: kart 2.000 (Kayıt 01.09.2026; 20.11.2026 ve 20.01.2027, 1.000'er); satış faturası 1.000 (01.10, vade 20.11); K'den önce bağsız tahsilat 1.000 (01.12 — kartın 1. taksitini kapatır); şüpheli 1.000 (10.12 — faturanın üstünde). Devrin parçası `:1k` 1.000, vade 20.11 (faturanın payı). K'den sonra karta taksit tahsilatı 400 (03.01.2027). Rapor günü 05.01.2027.
- Çıktı (iki saat diliminde aynı):
  - Devirsiz (yeni = eski): Alacak Yaşlandırma VG 600 · 31–60 1.000 · Şüpheli 600 · Toplam 1.600; cari kartı Gecikmiş 400; Nakit Akış "fatura 20.11.2026 400 (kalan)" + "kart 20.01.2027 600 2. taksit (kalan)"; takvimde 20.11.2026 400; Taksit Kartları Ödenen 1.400 / Kalan 600 (2. taksit 400 ödenmiş).
  - Devirli ESKİ (t253-p345b): devirsizle AYNI — VG 600 · 31–60 1.000 · Şüpheli 600; Gecikmiş 400; Taksit Kartları 1.400 / 600 (yalnız kalemin kaynağı 'Tahsil Edilecek Borç' — önceden var olan 2-c sınıfı).
  - Devirli YENİ (t253-p345c): VG 1.000 · 31–60 600 · Şüpheli 600; Gecikmiş 0; Nakit Akış yalnız "kart 20.01.2027 1.000 2. taksit"; takvimde gecikmiş 400 YOK; Taksit Kartları Ödenen 1.000 / Kalan 1.000 (girilen 400 kartta görünmüyor). Bakiye 1.600 ve Mizan 120 / 128 / 129 aynı.
  - İkinci devrin ön izlemesi (senaryo-4, devirli dosya, kesim 31.12.2027): ESKİ planda carinin açık şüphesiz 400'ü faturanın parçasından açık kalem olarak devrediliyor; YENİ planda bu kalem yok (açık 1.000 kartın 2. taksitinde) — hata bir sonraki yıla da taşınıyor.
- Kök neden: (2b) kartın K'de tutulmayan payını (burada K'de bağsız parayla kapanmış 1. taksit, 20.11) aynı vadeli herhangi bir `:<n>k` parçasıyla eşliyor. Bu parça kartın değil faturanın şüpheli payı. Yeni yılda karta gelen 400 faturanın 128 payını kapatıyor; devirsizde ise 400 kartın 2. taksitini kapatır. Önceki turun kodu tahsilatı hiç parçaya yazmıyordu, bu yüzden bu veride devirli = devirsizdi → GERİLEME bu farkla geldi.
- Kullanıcıya etkisi: cari kartında Gecikmiş 0 (doğrusu 400); Alacak Yaşlandırma'da 400 '31–60'tan 'Vadesi Gelmemiş'e geçiyor; gecikmiş 400 takvimden, Nakit Akış'tan ve hatırlatmadan düşüyor; Taksit Kartları'nda girilen tahsilat görünmüyor. Toplam, bakiye ve defter değişmiyor.
- En küçük düzeltme önerisi: parçayı karta vadeyle değil kalemin kimliğiyle eşle. Devir, parçanın hangi taksitin payı olduğunu biliyor; parça bu kimliği (kart + taksit) taşısın ya da devrin planından okunsun. Fatura payı parçası karta hiç eşlenmesin. Para çekirdeğine dokunduğu için komşulara mutabakat ve güvenilirlik testleri girer (ders 60). Kural sorusu DEĞİL: karar metni "devirli = devirsiz" diyor.

## BULGU YÜKSEK-2 (GERİLEME DEĞİL — karar eksik uygulanmış) — konu 2, madde (a): "Hangi Taksite" bağlı taksit tahsilatı

- Dosya:satır: server/lib/obligation-queue.mjs:1116-1117 (bağlı tahsilat önce yalnız kendi taksitinin parçasına; ARTAN kısım `take = min(inst.left, p.amount − viaParts)` ile kartın KENDİ taksitine yazılıyor. Oysa bu taksitin payı devirde 128'e alınmış ve kartta açılışla kapalı; devirsizde artan önce kartın en erken açık taksitine — burada şüpheli 1. taksite — gider). Ek olarak server/lib/receivable-aging.mjs:120-127 (komşu, bu farkta değişmedi): parçalar DB tutarıyla kalem sayılıyor, fazlası "en eski kalemden düşer" → kuyruğun hangi parçayı kapattığı yaşlandırmaya yansımıyor.
- Betikler: senaryo-1.mjs cari R6; senaryo-5.mjs cari X2; çıktılar s1-*.json, s5-*.json.
- (a) Artan kısım — R6: kart 3.000 (01.09; 20.09 / 20.10 / 20.02.2027), şüpheli 2.000 (10.12; parçalar `:1k` 20.09 ve `:2k` 20.10, 1.000'er). K'den sonra 2. taksite BAĞLI 1.200 (03.01.2027).
  - Devirsiz: VG 1.000 · 90+ 800 · Şüpheli 800; Gecikmiş 0; Nakit Akış yalnız "3. taksit 1.000".
  - Devirli YENİ: VG 800 · 61–90 1.000 · Şüpheli 800; Gecikmiş 200; Nakit Akış "20.09.2026 200 Tahsil Edilecek Borç" + "3. taksit (kalan) 800".
  - Devirli ESKİ: 61–90 1.000 · 90+ 800; Gecikmiş 1.000 (daha kötü — gerileme yok).
- (b) En eski olmayan parçaya bağlı tahsilat — X2: aynı kart, şüpheli 2.000; 2. taksite BAĞLI 500.
  - Devirsiz: 61–90 500 · 90+ 1.000 (2. taksit kapanır).
  - Devirli YENİ: 61–90 1.000 · 90+ 500 (yaşlandırma 500'ü en eski parçadan düşüyor).
  - Devirli ESKİ: VG 500 · 61–90 1.000 · 90+ 1.000; Gecikmiş 500.
  - Gecikmiş ve Nakit Akış yenide devirsizle aynı; yalnız dilim farklı.
- Kök neden: karar (S-DKP345B-1 = A, "devirli = devirsiz") kuyruğun kapamasına uygulanmış, iki uçta eksik kalmış: (a) bağlı tahsilatın artanı öbür parçalara değil kartın devirde kapanmış taksitine gidiyor; (b) Alacak Yaşlandırma okuyucusu parçanın kuyruktaki kalanını değil DB tutarını alıp fazlasını en eski kalemden düşüyor.
- En küçük düzeltme önerisi: (a) bağlı tahsilatın kendi parçasından artanını önce kartın öbür parçalarına (s2 sırasıyla), sonra kartın taksitlerine yaz — bağsız tahsilatın yolu (:1129-1135) zaten böyle; (b) yaşlandırmada parça kalemi kuyruğun o parça için hesapladığı kalanla girsin (ya da kapanan parça kuyruktan okunsun). Para çekirdeği → komşulara mutabakat ve güvenilirlik (ders 60).

## BULGU ORTA-1 (ÖNCEDEN VAR — gerileme değil; dk-p345b ORTA-1'in komşu yolu) — konu 1 / 2, madde (c): parçanın şüphesiz kalanı takvimde / Nakit Akış'ta "taksit" yerine "Tahsil Edilecek Borç"

- Betikler: senaryo-1.mjs cari R7 (3. taksite bağlı 300); senaryo-5.mjs cari X1 (K sonrası bağsız 300).
- Durum: K'den sonra gelen tahsilat 128'i azaltınca (defterin şüpheli payı önce kapatma kuralı — iki dosyada aynı) bir parça kısmen şüphesiz kalıyor. Devirsizde bu kalan kartın taksitidir; devirlide ayrı bir devir satırıdır.
  - R7: devirsiz "20.10.2026 300 2. taksit (kalan)"; devirli (yeni = eski) "20.10.2026 300 account Tahsil Edilecek Borç".
  - X1: devirsiz "kart 20.12.2026 300 1. taksit (kalan)"; devirli (yeni = eski) "20.12.2026 300 account Tahsil Edilecek Borç".
  - Dilimler, Gecikmiş, bakiye ve Mizan iki dosyada aynı.
- Kullanıcıya etkisi: dk-p345b ORTA-1 ile aynı sınıf — Vade Takip / takvim / Nakit Akış'ta kalem taksit kartından değil cariden geliyor; para sayısı doğru.
- Öneri: parça satırının Nakit Akış / takvim adı ve kaynağı, parçanın ait olduğu taksitten gelsin ("2. taksit (kalan)"). Para kuralı değil; görünüm. Eski kodda da var; YENİ TUR AÇIP AÇMAMA kararı ana oturumda (programın gösterdiğini değiştirdiği için 20.11 kuralına girmez).

## BULGU ORTA-2 (KULLANICIYA SORULMALI) — konu 2, BAŞ MİMAR YORUMU (2-b): Taksit Kartları'nda devirden sonraki tahsilat görünmüyor

- Betik: senaryo-1.mjs carileri R8 (iki tahsilat 300 + 500), R5, RA; s1-*.json `kartlar`.
- Çıktı — R8 (kart 2.000; 20.11 ve 20.01.2027; 1. taksit şüpheli):

  | Dosya | Ödenen | Kalan | Taksitler |
  |---|---|---|---|
  | Devirsiz | 800 | 1.200 | 1. taksit 800 ödenmiş |
  | Devirli ESKİ | 1.800 | 200 | tahsilat 2. taksitte |
  | Devirli YENİ | 1.000 | 1.000 | devirdeki gibi DEĞİŞMEDİ — girilen 800 kartın satırında hiç görünmüyor |

  Aynı sınıf: R5 (yeni 1.000 / 1.000, eski 1.600 / 400, devirsiz 600 / 1.400) ve RA (yeni 1.000 / 1.000, eski 1.300 / 700, devirsiz 300 / 1.700). Cari bakiyesi, Gecikmiş ve yaşlandırma yenide devirsizle aynı.
- Değerlendirme: kart okuyucusu kuyruğun kapamasını okuyor (eski ≠ yeni, farkın doğrudan sonucu). Yeni kuralla tahsilat 128 parçasını kapattığı için kartın satırı değişmiyor. Bu, önceki görünümün aynı sınıfı değil: eskide tahsilat kartta (yanlış taksitte de olsa) görünüyordu; yenide hiç görünmüyor. Para sayısı (bakiye, dilim) doğru, kartın Ödenen / Kalan'ı devirsizden farklı. Kullanıcı karta tahsilat girip kartta değişiklik görmüyor.
- KULLANICIYA SORULMALI (görünüm ve para gösterimi kuralı; ders 43): devirden sonra şüpheliye alınmış taksitine tahsilat gelen kart Taksit Kartları'nda nasıl görünsün?
  - A (öneri): devirsiz gibi — kart şüpheliye aktarılan taksitini açık gösterir ve tahsilat orada görünür (R8: Ödenen 800 / Kalan 1.200).
  - B: bugünkü yeni hâl — şüpheliye aktarılan pay kartta 'ödenmiş' görünür, karta gelen tahsilat kartın Ödenen'ini değiştirmez (R8: 1.000 / 1.000; tahsilat cari ekstresinde görünür).
  - C: Uç durum böyle kalsın (BİLİNEN SINIR).
  - Yaygın programlarda nasıl: okunmadı.
  - Ekstre, tahsilat formundaki taksit listesi, WhatsApp / taksit hatırlatması bu turda DENENMEDİ (aşağıda).

## NE ARA — madde madde
- (a) Konu 1 ve 2'nin kabulü ve kenarları — DENENDİ, iki saat dilimi, eski kodla karşılaştırmalı.
  - senaryo-1: R1 tahsilat sonra iade, R2 kısmi iade, R3 tahsilat silme, R4 tahsilat düzenleme, R5 aynı vadeli fatura ve kart parçası, R6 bağlı + artan, R7 taşınan taksite bağlı, R8 iki tahsilat, R9 fatura parçası, RA erken vadeli fatura.
  - senaryo-5: X1 1-b + bağsız, X2 bağlı ikinci parça, X3 1-b + kart tahsilatı.
  - Yenide devirli = devirsiz: R1, R2, R3, R4, R8, RA, X1 (dilim), X3. Eskide ≠ idi: R2, R4, R8, RA, X3 (konu 2'nin kabulü doğrulandı).
  - Hatalar: YÜKSEK-1 (R9), YÜKSEK-2 (R6, X2), ORTA-1 (R7, X1).
- (b) Kilit ve kayıt bağı — DENENDİ (senaryo-2.mjs, s2-*.json). Dönem Kilidi 03.01.2027'den önce ve sonra tahsilatlar (L1 bağsız, L2 bağlı, L3 büyük).
  - Kilitli tahsilatı düzenle / sil ve kilitli güne yeni tahsilat: iki dosyada, iki kodda 409 ve aynı Türkçe ileti ("Bu taksit hareketi 03.01.2027 tarihli; 03.01.2027 ve öncesi kapatılmış (kilitli) dönemdir…").
  - Kilitten sonraki tahsilatlar 200.
  - Yenide L1–L3 devirli = devirsiz (dilim, Gecikmiş, Nakit Akış, takvim). Eskide üçü de ≠ idi. Reddedilmesi gereken geçen ya da geçmesi gereken reddedilen işlem YOK.
- (c) Komşular — DENENDİ (kısmen).
  - Alacak Yaşlandırma, cari kartı, Nakit Akış, takvim (dues), Geciken Taksitler (bu verilerde satır yok, iki kodda aynı), Taksit Kartları (ORTA-2), Mizan 120 / 128 / 129 / 100 (bütün senaryolarda devirli = devirsiz, yeni = eski).
  - Devirsiz dosya: her senaryoda yeni = eski (bütün çıktı nesnesi aynı).
  - 2.5.2 ile devredilmiş dosya (senaryo-3; v2.5.2'nin gerçek koduyla API'den devredildi, yeni ve eski kodla açıldı): devirli çıktı YENİ = ESKİ (iki TZ) — eksiz şüpheli satırına eklenen 'lead' bu verilerde (kısmen şüpheli taksit, aynı vadeli iki kart, iki Borç Yaz, karta tahsilat) hiçbir sayıyı değiştirmedi.
  - Devir ön denetimi (ilk devrin planı ve sorunları): yeni = eski (senaryo-4, `ilkPlan` aynı, sorunlar []).
  - İkinci devrin ön izlemesi (sahte saat 05.01.2028, kesim 31.12.2027): sorunlar [] ikisinde de; şüpheli parçaların içeriği aynı. ESKİ planda ORTA-1'in eski hâli ve ÖNCE-1 yüzünden şüphesiz parça kalanları açık kalem olarak devrediliyordu, YENİDE yok (beklenen düzelme). W3'te YÜKSEK-1 sonraki yıla taşınıyor.
  - Devri Yenile, Geri Al, mobil özet, Ekstre, Cari Mizanı — DENENMEDİ (aşağıda).
- (d) Testler — eski kodda kırmızı ve iki TZ koşusu ana oturumda yapıldı, YENİDEN KOŞULMADI. Ders 59 tablosu aşağıda.

## DERS 59 — farkın testi hangi yanlış yolu ayırt edemiyor
- "Parçayı YALNIZ vadeyle eşle" (bu farkın kendi yolu, YÜKSEK-1) — AYIRT EDİLEMEZ: Q-verilerinde aynı vadeli başka kalemin parçası yok (Q8'in faturası karta eşlenmiyor, çünkü carisinde kart yok). R9 verisi ayırt eder.
- "Hangi Taksite seçimini yok say" (bağlıyı bağsız gibi en erken parçaya yaz) — AYIRT EDİLEMEZ: Q7 tek parçalı, bağlı taksit zaten en erken parça. X2 gibi ikinci parçaya bağlı veri kuyrukta ayırır, ama yaşlandırma okuyucusu (YÜKSEK-2 (b)) bugün onu da göstermez.
- "Parçayı her zaman öne al" — test yorumunda "AYIRT EDİLEMEZ — program reddeder (due-before-start)" deniyor; bu YANLIŞ. Parçadan erken vadeli şüphesiz kalem programda kurulabiliyor: RA / X1 — şüpheli kaydından (10.12) SONRA kesilen satış faturası 500, vade = belge günü 15.12; parçanın vadesi 20.12; program 200 ile kabul etti. Bugünkü kod bu veride devirli = devirsiz (X1 dilimleri ve Gecikmiş 500 aynı). "Her zaman öne al" yolunda K sonrası bağsız 300 önce parçayı kapatır; Nakit Akış'ta fatura kalanı 200 yerine 500 beklenir. Bu son cümle çıkarımdır; mutant koşulmadı (DOĞRULANMADI).
- "Belge tarihine göre sırala" (eski s2), "tahsilatı kartın taşınan taksitine yaz" (eski kod) — Q1 / Q5 tabanda kırmızı (ana oturumun koşusu; bu turda yeniden koşulmadı).

## BAŞ MİMAR YORUMLARI — değerlendirme
- (1-a) Uyuyor. Aynı vadeli iki taksit (R5 fatura + kart; senaryo-3 V3), kısmen ödenmiş ve kısmen şüpheli taksit (testin Q1'i; 2.5.2 dosyasında V1), ikinci devir (parça satırı yeniden devredilince adı `devir-2027-supheli-<kayıt>:<n>k`, günü = asıl vade; yeni ve eskide aynı içerik), 2.5.2 dosyası (yeni = eski): devirli = devirsiz ya da eski = yeni. Kaynak adı farkı yalnız ORTA-1 / 2-c sınıfında.
- (1-b) 'Parça önce' kuralı yalnız EŞİT vadede (s2 anahtarında vadeden SONRA) — kod böyle. Parçadan erken vadeli şüphesiz açık kalem KURULABİLİR: şüpheli kaydından sonra kesilen, vadesi belge günü olan satış faturası (RA, X1, X3). Bugünkü kod bu verilerde doğru (devirli = devirsiz). Testler bu ayrımı görmüyor; test yorumundaki "program reddeder" iddiası yanlış (ders 59 tablosu).
- (2-a) Kısmen uyuyor:
  - Seçimsiz tahsilat (R8, testin Q5'i), parçadan büyük tahsilat (testin Q6'sı), iade (R1 / R2), silme (R3), düzenleme (R4) ve Dönem Kilidi (L1–L3): devirli = devirsiz.
  - Devir açılış ödemesi hariç tutuluyor (`!p.line.devirOpening` — kod; ayrı veriyle denenmedi).
  - Bağlı tahsilatın artanı ve ikinci parçaya bağlı tahsilat: YÜKSEK-2.
  - Başka kalemin parçası: YÜKSEK-1 (GERİLEME).
  - 120 / 128 / 129 Mizan ve Alacak Yaşlandırma özeti toplamı her senaryoda iki dosyada aynı (Toplam, Şüpheli); dilim farkları yalnız bulgulardaki carilerde.
- (2-b) Gerileme sayılmalı (görünüm): eskide tahsilat kartta görünüyordu, yenide görünmüyor. Para gösterimi kuralı → ORTA-2, KULLANICIYA SORULMALI.
- (2-c) Bu farkla ilgisi yok: fatura kaleminin kaynağı (R5 / RA / X1 / X3 'account Satış faturası' ↔ 'invoice … (kalan)') eski kodda da aynı.
  - İkinci devrin planında şüpheli dizisinin SIRASI yeni ↔ eski farklı (supheli[0] ↔ [2] yer değiştiriyor; içerik aynı). Aynı kodda UTC ↔ İstanbul'da da DB okuma sırası değişiyor (s4 `ikinciDb`). Bu sıra kimliklerden geliyor, farkla ilgili görünmüyor → SONRAKİ SÜRÜME.

## DEVİR NEDEN DURDU
Bu fark devir denetimini değiştirmiyor: ilk devrin planı ve sorunları (boş) yeni = eski (senaryo-4); ikinci devrin ön izlemesinde de sorun listesi ikisinde boş. Durduran bir neden üretilmedi, bu yüzden cümle okunamadı. Devri Yenile ve Geri Al denenmedi.

## DOĞRULANMADI
- "Parçayı her zaman öne al" mutantının X1 verisinde Nakit Akış'ta fatura kalanını 500 göstereceği (çıkarım; mutant koşulmadı).
- YÜKSEK-1'de takvimden "Tahsil Et"in ve taksit hatırlatmasının davranışı (yalnız API çıktısı okundu; ekran açılmadı).

## DENENMEYEN (nedeniyle)
- Ekran yürüyüşü (Taksit Kartları satırı, tahsilat formundaki "Hangi Taksite" listesi, cari ekstresi, WhatsApp / taksit hatırlatması): süre (hedef ~1 saat); API'den okunan sayılar raporda.
- Devri Yenile, Geri Al: fark bu yolların girdisine (ilk yılın devirsiz dosyası) dokunmuyor — devir satırı yokken withDevir girdiyi aynen döndürüyor. Gerçek koşu yapılmadı.
- Mobil özet, Ekstre, Cari Mizanı (hesap Mizanı 120 / 128 / 129 / 100 okundu).
- Karşılıksız çekle ödenen kart tahsilatı (ters kayıt → kart havuzu eksi): viaParts eksi havuzda geri alınmıyor (:1137-1155 yalnız `targets`'ı azaltıyor). R1 / R2 iadelerinde sonuç devirsizle aynı çıktı; çek yolu denenmedi.
- Birden çok kartta aynı vadeli parçaların çapraz eşlenmesi (testin Q9'u dışında, iki kartın da tutulmayan payı olduğunda).
- Farkın kendi testlerinin eski kod / iki TZ koşusu, tam npm test, kâhin, mutabakat / güvenilirlik: ana oturumda (görev metni gereği yeniden koşulmadı).

## SONRAKİ SÜRÜME
- Devir Raporu / ikinci devir planında şüpheli satırlarının sırası kimliğe göre (içerik aynı; 2-c).
- Test yorumundaki "parçayı her zaman öne al — program reddeder" iddiasının düzeltilmesi ve X1 / X2 / R9 benzeri ayırt edici verilerin teste eklenmesi (YÜKSEK-1 / YÜKSEK-2 düzeltilirse o turun testine girer; yalnız test düzeni olarak kalırsa buraya).

## OKUNAN DOSYALAR
CLAUDE.md, docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md, docs/devir/2.5.3-DEVAM/dk-p345c-istem.txt, docs/devir/2.5.3-DEVAM/dk-p345c-girdi.md, farkın kendisi (server/lib/obligation-queue.mjs, test/devir-p4a-yaslandirma-253.test.mjs). Program: server/lib/obligation-queue.mjs (withDevir, bondLockOf, card payments 1c, holdDoubtful, doubtfulBefore), server/lib/receivable-aging.mjs (reconcileReceivables), server/lib/bank/doubtful.mjs (linkedShares başı), server/routes/plans.mjs (entries uçları). Test yardımcıları: test/banka-210-ortak.mjs, test/fixtures/devir-d4a-yeni-yil.mjs, devir-d4b1-ortak.mjs, devir-d4b2-ortak.mjs (restart). Okunmadı (bağımsızlık): 2.5.3-DEVAM'daki öbür dosyalar, iş listeleri / KAYIT, test/bagimsiz, öbür kanıtlar, yedek dallar, öbür ajan klasörleri.
