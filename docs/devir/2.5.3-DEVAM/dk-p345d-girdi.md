# DAR KONTROL P345d — KARAR METİNLERİ VE BULGU KAYDI (AYNEN; üretici docs/devir/2.5.3-DEVAM/dkp345d-uret.py)

Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no).

## A. Bu turun konusu — önceki dar kontrolün (dk-p345c) dört bulgusu ve ders 59 notu (AYNEN; ana oturum yeniden üretti)

## BULGU YÜKSEK-1 (GERİLEME) — konu 2, madde (a) / (c): karta gelen taksit tahsilatı BAŞKA kalemin (faturanın) şüpheli parçasını kapatıyor

- Dosya:satır: server/lib/obligation-queue.mjs:257-282 (withDevir (2b): `…:<n>k` parçası karta YALNIZ VADEYLE eşleniyor (`kalemParts.get(piece.vade)`); parçanın hangi kalemin payı olduğu — kartın taksiti mi, bir fatura mı — okunmuyor; kartın tutulmayan payına K'de BAĞSIZ parayla kapanmış pay da giriyor) + :1129-1135 (bağsız tahsilat bütün devirParts'a gidiyor).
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

## DERS 59 — farkın testi hangi yanlış yolu ayırt edemiyor
- "Parçayı YALNIZ vadeyle eşle" (bu farkın kendi yolu, YÜKSEK-1) — AYIRT EDİLEMEZ: Q-verilerinde aynı vadeli başka kalemin parçası yok (Q8'in faturası karta eşlenmiyor, çünkü carisinde kart yok). R9 verisi ayırt eder.
- "Hangi Taksite seçimini yok say" (bağlıyı bağsız gibi en erken parçaya yaz) — AYIRT EDİLEMEZ: Q7 tek parçalı, bağlı taksit zaten en erken parça. X2 gibi ikinci parçaya bağlı veri kuyrukta ayırır, ama yaşlandırma okuyucusu (YÜKSEK-2 (b)) bugün onu da göstermez.
- "Parçayı her zaman öne al" — test yorumunda "AYIRT EDİLEMEZ — program reddeder (due-before-start)" deniyor; bu YANLIŞ. Parçadan erken vadeli şüphesiz kalem programda kurulabiliyor: RA / X1 — şüpheli kaydından (10.12) SONRA kesilen satış faturası 500, vade = belge günü 15.12; parçanın vadesi 20.12; program 200 ile kabul etti. Bugünkü kod bu veride devirli = devirsiz (X1 dilimleri ve Gecikmiş 500 aynı). "Her zaman öne al" yolunda K sonrası bağsız 300 önce parçayı kapatır; Nakit Akış'ta fatura kalanı 200 yerine 500 beklenir. Bu son cümle çıkarımdır; mutant koşulmadı (DOĞRULANMADI).
- "Belge tarihine göre sırala" (eski s2), "tahsilatı kartın taşınan taksitine yaz" (eski kod) — Q1 / Q5 tabanda kırmızı (ana oturumun koşusu; bu turda yeniden koşulmadı).

ANA OTURUM YENİDEN ÜRETTİ (17.12.2026; dar kontrolün senaryo-1 / senaryo-5 betikleri, t253-p345c ve t253-p345b, TZ=UTC ve Europe/Istanbul; iki TZ aynı): R9 devirsiz VG 600 · 31–60 1.000, Gecikmiş 400, kart 1.400 / 600; yeni devirli VG 1.000 · 31–60 600, Gecikmiş 0, kart 1.000 / 1.000. R6 devirsiz VG 1.000 · 90+ 800, Gecikmiş 0, kart 1.200 / 1.800; devirli Gecikmiş 200. X2 devirsiz 61–90 500 · 90+ 1.000; devirli 61–90 1.000 · 90+ 500. R7 devirli 'Tahsil Edilecek Borç 300'. R8 kart devirsiz 800 / 1.200, devirli 1.000 / 1.000.

## B. Kullanıcı kararları (sorular ve yanıtlar; AYNEN)

- S-DKP345C-FREN (SORULDU 17.12 → YANITLANDI 17.12 ~03:30 UTC, kullanıcı AYNEN: "Önerini uygula" → A; ders 46 / 53 — yanıt BEKLENİR, 5 dk yetkisi yok): borç sırası ailesinde iki dar kontrol üst üste gerileme verdi. A (ÖNERİ): tek tur P345d — YÜKSEK-1 (parça kalem kimliğiyle eşlensin), YÜKSEK-2 (bağlı tahsilatın artanı önce öbür parçalara; yaşlandırma parçanın kuyruk kalanıyla), ORTA-1 (parça adı / kaynağı taksitten), S-DKP345C-1 yanıtı; kabul verisi dar kontrolün R6 / R8 / R9 / X1 / X2 verileri (düzeltme ajanının değil); sonra yeni dar kontrol. B: P345c geri alınır (t253-p345b'de kalınır; S-DKP345B-1 = A BİLİNEN SINIR, dk-p345b ORTA-1 açık kalır). C: P4a ailesinin tamamı (şüpheli satırın kalemlere bölünmesi) 2.5.4'e; 2.5.3 t253-p345 öncesi davranışla (devirli yaşlandırma dilim farkı BİLİNEN SINIR).

- S-DKP345C-1 (SORULDU 17.12 → YANITLANDI 17.12 ~03:30 UTC, kullanıcı AYNEN: "Önerini uygula" → A; ders 43 — yanıt BEKLENİR): devirden sonra şüpheliye alınmış taksitine tahsilat gelen kart Taksit Kartları'nda nasıl görünsün? Örnek R8 (kart 2.000; 1. taksit 1.000 şüpheliye alınıp devredildi; yeni yılda karta iki tahsilat toplam 800): devirsiz Ödenen 800 / Kalan 1.200; bugünkü yeni kod 1.000 / 1.000 (girilen 800 kartta görünmez); eski kod 1.800 / 200. Bakiye (1.200) üçünde aynı. A (ÖNERİ): devirsiz gibi — 800 / 1.200. B: bugünkü yeni hâl. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: okunmadı.

- S-P345D-1 (SORULDU 17.12 → YANITLANDI 17.12 04:39 UTC, kullanıcı AYNEN: "Önerini uygula" → A; program zaten A — kod değişmez; devirsiz dosyanın ikinci devir planının 2027 ekranından farklı dağıtması ayrı incelenir; ders 43 — yanıt BEKLENİR): ikinci devirde kapama sırası. Veri W3 (R9 benzeri: kart 2.000 + aynı vadeli fatura 1.000, şüpheli faturada; 2027'de karta 400 tahsilat; ikinci devir 31.12.2027). Yeni kod: ikinci devir yılın kendi ekranlarını izler — 2. taksit 600 ve fatura kalanı 400 ayrı Açık Kalem (vade 20.11.2026); 2027 ekranları devirli = devirsiz. Devirsiz dosyanın tek devri ise 2. taksit 1.000, fatura kalanı Borç Toplamı içinde (eski kodda da böyle; devirsiz planın kuyruğu 2027 ekranından farklı dağıtıyor — kök neden okunmadı). Toplam taşınan, bakiye, 120 / 128, şüpheli 600 her durumda aynı. A (ÖNERİ): ikinci devir yılın ekranlarını izler (yeni davranış); devirsiz planın ekrandan farkı ayrı bulgu olarak incelenir. B: ikinci devir devirsiz planla aynı olur (plan / plan okuyucusuna ayrı kural). C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: okunmadı.

- S-DKP345B-1 (SORULDU → YANITLANDI 14.12 03:49 UTC, kullanıcı AYNEN: "Önerini uygula" → A; ders 43 — devirden sonra taksit tahsilatının kapama sırası; dk-p345b ÖNCE-1, ana oturum iki TZ yeniden üretti): taksit kartının (taksitler 20.11.2026 ve 20.01.2027, 1.000'er) 1. taksiti şüpheliye alınıp devredildi; yeni yılda karta 400 taksit tahsilatı girildi. Devirsiz dosyada 400 gecikmiş şüpheli 1. taksidi kapatır (Gecikmiş 0, VG 1.000 · 31–60 600). Devirli dosyada (eski ve yeni kod aynı) 400 gelecek 2. taksidi kapatır (VG 600 · 31–60 1.000; cari kartında Gecikmiş 400; Nakit Akış'ta ayrıca 400 'Tahsil Edilecek Borç'). Toplam 1.600 iki dosyada aynı. A (ÖNERİ): karta gelen taksit tahsilatı önce şüpheliye (128) alınmış taksit parçasını kapatsın — devirli = devirsiz, F-4 = A ile aynı yön. B: bugünkü gibi kalsın. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: okunmadı.

BAŞ MİMAR KARARI (17.12.2026; kullanıcıya gösterildi, değiştirebilir): düzeltme iki dosyaya daha dokundu ve ikisi kabul edildi — (1) genel defterin devir kimliği ayrıştırması yeni parça kimliği biçimini (kart payı ':<n>t.<taksit kimliği>'; fatura payı 'k', faturasız pay 'f' aynen) tanıyor, yoksa devir 'Devir Denetimi Tutmadı' ile duruyordu; (2) cari ekranının vade kalemi okuyucusu devrin kart parçasını atlıyor (parça kartın taksitinde gösterildiği için). Parça kimliği biçimi önceki turda yayımlanmamıştı; 2.5.2 ile devredilmiş dosyanın eksiz satırı aynen; göç yok.

## C. Önceki turların kararları (bağlam; DEĞİŞMEZ)

### Plan — P4a ve F-4 (plan 278–283, 456–466)
**P4a — Devirli yaşlandırma dilimleri** (F-4 yanıtına bağlı; C seçilirse paket YOK)

- B: 235, 236, 228.

- Alan: `server/lib/receivable-aging.mjs`, `server/lib/devir/apply.mjs` + `renew.mjs` + `report.mjs` (şüpheli devir satırının kalemlere bölünmesi).

- Beklenen: F-4 yanıtı + devirsiz dosya (BM-UD4586-DVR-1 = A); B 235–236 örnek sayıları; KB-2.

- Toplam 4–8 saat (S-BRLD-2 devir uygulamasına dokunur — büyükse ikiye: dilim hesabı / devir satırı bölme).

- Çakışma: P2 (renew), P3a (report), P5 (apply).

**F-4 (ders 43) — devirden sonraki iki yaşlandırma dilimi (S-BRLD-1, S-BRLD-2 — B'de "2.5.3'te yeniden sorulur").**

- S-BRLD-1. Örnek: 16.12.2026'da açık alıştan iade 120; rapor günü 05.01.2027 → devirli dosyada "1–30 Gün", devirsiz dosyada "Vadesi Gelmemiş"

  (devirsizin cari kartı 120'yi gecikmiş gösteriyor; bakiye ve defter ikisinde de aynı).

  - **A (öneri):** belge günü esas — devirsiz de "1–30 Gün" (rapor kartla uyumlu). Mali müşavir görüşü: A yönü.

  - B: devirli de "Vadesi Gelmemiş" (devirsizin bugünkü hâli).

  - C: Uç durum böyle kalsın (BİLİNEN SINIR).

- S-BRLD-2. Örnek: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor 05.01.2027 → devirsiz 90+ 1.000 / 31–60 1.000; devirli 90+ 1.500 /

  31–60 500 (toplam, gecikmiş, bakiye aynı).

  - **A (öneri):** şüpheli devir satırı kalemlere bölünür (devir, Devir Raporu, Devri Yenile) — devirli = devirsiz. Mali müşavir: VUK 323 A'yı

    destekler. Bedeli P4a'nın büyük kısmı (devir uygulamasına dokunur).

  - B: devirsiz de şüpheliyi en eski kaleme yığar.

### İş listesi B 236 ve kararlar S-BRLD-2 / BM-SORU-46 (F-4 = A) (L 236, 362, 869)
- BİLİNEN SINIR (S-BRLD-2 = C; kullanıcı 11.12.2026 03:47 UTC, AYNEN: "önerilerini uygula"; D BM-SORU-32): şüpheli alacak payı birden çok kaleme düşen caride devirden sonra Alacak Yaşlandırma dilimleri farklı dağılır (örnek: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor günü 05.01.2027 — devirsiz 90+ 1.000 / 31–60 1.000; devirli 90+ 1.500 / 31–60 500: şüpheli devir satırı en eski kalemin günüyle); toplam, Toplam Gecikmiş, Şüpheli sütunu, kart bakiyesi ve gecikmiş devirli = devirsiz. 2.5.3'te A önerisiyle (şüpheli devir satırı kalemlere bölünür — devir, Devir Raporu, Yenile) yeniden sorulur; mali müşavir: VUK 323 A'yı destekler, 2.5.2 için C kabul edilebilir.

- S-BRLD-2 (YANITLANDI 11.12.2026 03:47 UTC = C (öneri — uç durum: böyle kalır, BİLİNEN SINIR; A 2.5.3'te yeniden sorulur) — kullanıcı AYNEN: "önerilerini uygula"; D BM-SORU-32, iş listesi B; en son 11.12.2026 03:30 UTC ara raporun son iletisinde yeniden gösterilmişti; SORULDU 11.12.2026 00:29 UTC; en son 11.12.2026 ~01:30 UTC turun son iletisinde S-MS-1 ile birlikte yeniden gösterildi — mali müşavir: VUK 323 A'yı (kalem bazlı) destekler, 2.5.2 için C kabul edilebilir; yanıt beklendi, ders 43 — 5 dk yetkisi uygulanmadı — 3 saatlik ara raporun (ortam alarmı 00:22) SON iletisinde beş soru birlikte [DÜZELTME: 00:24 UTC'de kaydedilmişti, ama o ileti kapsayıcı ~00:24 UTC'de yeniden başlayınca kullanıcıya GİTMEDİ; soruluş anı 00:29 UTC, 5 dk yetkisi bu andan sayılır] (S-DKSON-1, S-BRLD-1, S-BRLD-2, KS39-1, S-HIZ-BRL-1), her biri seçenekler ve öneriyle; ders 43 — 5 dk yetkisi UYGULANMAZ, yanıt beklenir; ÖNCE SORULACAK 10.12.2026 21:54 UTC — turun son iletisinde sorulacak; ders 43, 5 dk yetkisi UYGULANMAZ; D BM-BIRLESIK-D-R): şüpheli alacak payı birden çok kaleme düşen caride devirden sonra Alacak Yaşlandırma dilimleri. Veri: 1.000 (20.08) + 1.000 (20.11), şüpheli 1.500, rapor 05.01.2027. Devirsiz: 90+ 1.000 / 31–60 1.000; devirli: 90+ 1.500 / 31–60 500 (şüpheli devir satırı en eski kalemin günüyle — bu turun 'asıl gün' düzeltmesi; tur öncesinde şüpheli 1.500 1–30'a düşüyordu). Toplam, Toplam Gecikmiş, Şüpheli sütunu, kart bakiyesi ve gecikmiş: devirli = devirsiz. A: şüpheli devir satırı kalemlere bölünerek yazılır (devir satırı yapısı değişir — devir, Devir Raporu, Yenile; 2.5.3). B: en eski gün (programın bugünkü davranışı) kural olarak kalır. C (ÖNERİ — uç durum): böyle kalsın, BİLİNEN SINIR; A 2.5.3'te yeniden sorulur. Yaygın programlarda: okunmadı. Yanıt birleşik ağacı BEKLETMEZ.

- BM-SORU-46 (KULLANICI KARARI 11.12.2026 19:56 UTC; AYNEN: "önerilerinin hepsini uygun"): 2.5.3 plan taslağının sekiz sorusu ÖNERİYLE yanıtlandı — F-1 = B (Gider Ödemesi kodu Ödeme Hatırlatma ile 2.5.4'te, BM-PG-2 sırasıyla; 2.5.3'te yalnız kılavuz hap bilgisi), F-2 = A (2.5.4 Ödeme Hatırlatma + Gider Ödemesi, 2.5.5 Gelir Tablosu / Bilanço), F-3 = A (2.5.3 = ÇEKİRDEK: P00, KB-1, KB-2, P0, P1, P2, G1, P3a, P3b, P4a, P4b; kalan paketler kesme sırasıyla 2.5.4 listesine; çekirdek bitince bitiş çizgisi kuralları 2.5.3'e de), F-4 = A (S-BRLD-1 = A belge günü esas; S-BRLD-2 = A şüpheli devir satırı kalemlere bölünür — ders 43, kullanıcının kendi iletisi), F-5 = A (2.5.2'de yazılmış iadelerin kestiği taksit kaydı güncellemede olay sırasından yeniden kurulur, sonuç 2.5.1 ile aynı; okunamayan dosyada B'ye düşülür ve söylenir — ders 43), F-6 = A (mali müşavir kör noktaları 2.5.3'te yalnız inceleme), F-7 = A (Diğer Gider varsayılanı 659 kalır, formda 770 ipucu — ders 43), F-8 (a) = A (devirde defter türü şirket ayarından arşive), (b) = A (Muhasebe rolü Devir Raporu'nu okur). BAŞ MİMAR YORUMU (kullanıcıya gösterilir, değiştirebilir): bu ileti F-3 = A ile kapsamı da onayladığı için 2.5.3 PLANI ONAYLI sayılır; kod yine 2.5.2 PR'ı birleşip Açık iş 2.5.3'e geçince başlar. H-2 kör noktası (2.5.2 ile devredilmiş, S-KDVB-1 yoluna düşmüş dosyayı tanıyan uyarı) plan onayından önceki iletide gösterildi; 2.5.3'te ayrı soru olarak açılır.
