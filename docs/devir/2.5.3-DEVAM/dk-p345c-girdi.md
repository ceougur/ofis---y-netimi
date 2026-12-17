# DAR KONTROL P345c — KARAR METİNLERİ VE BULGU KAYDI (AYNEN; üretici docs/devir/2.5.3-DEVAM/dkp345c-uret.py)

Karar metinleri kullanıcıya gösterildi; dayanağın bunlar ve programın kendisi. Kaynaklar: docs/2.5.2-IS-LISTESI.md (L satır no), docs/devir/2.5.3-PLAN-TASLAK.md (plan satır no).

## A. Bu turun konusu 1 — önceki dar kontrolün bulgusu ORTA-1 (AYNEN; ana oturum yeniden üretti)

- Dosya:satır: server/lib/devir/plan.mjs:252-253 (parça günü artık taksitin vadesi) ↔ server/lib/obligation-queue.mjs:1416-1440 (holdDoubtful, S2 sırası: vade ↑ → belge tarihi ↑).
- Veri (cari A): taksit kartı 3.000 (Kayıt 01.09.2026; 20.09 / 20.10 / 20.11, 1.000'er), taksit tahsilatı 500 (25.09), şüpheli 2.000 (10.12); rapor günü 05.01.2027.
- Devirsiz: borç sırası 1. taksit 500 (şüpheli 500), 2. taksit 1.000 (şüpheli 1.000), 3. taksit 1.000 (şüpheli 500) → açık şüphesiz 500 = 3. taksit. Takvim: "20.11.2026 500 3. taksit"; Nakit Akış gecikmiş: "A kart 20.11.2026 500 plan 3. taksit (kalan)".
- Devirli YENİ (t253-p345b): parçalar :1k 500 (20.09), :2k 1.000 (20.10), :3k 500 (20.11) — doğru. AMA yeni yılın borç sırasında 20.11 vadesinde kartın 3. taksiti (belge tarihi 01.09.2026) ile devir parçası :3k (belge tarihi 10.12.2026) eşit vadeli; S2 belge tarihine bakınca şüpheli pay KARTIN 3. taksitine (şüpheli 500) düşüyor, devir parçası :3k 500 şüphesiz AÇIK kalıyor. Sonuç: takvim "20.11.2026 500 Tahsil Edilecek Borç" (3. taksit YOK); Nakit Akış gecikmiş "A 20.11.2026 500 account Tahsil Edilecek Borç" (taksit satırı YOK).
- Devirli ESKİ (t253-p345): parça tek (:1k 2.000, 01.09.2026 — kart günü); bütün şüpheli pay parçada, kartın 3. taksiti açık 500 → takvim ve Nakit Akış devirsizle AYNI ("3. taksit"). Yani bu kalemde GERİLEME (eski: yaşlandırma yanlış, takvim / Nakit Akış doğru; yeni: yaşlandırma doğru, takvim / Nakit Akış kalemin türü yanlış).
- Aynı kalan: tutar (500), gün (20.11.2026), cari bakiye (2.500), Gecikmiş (500), Alacak Yaşlandırma (devirli = devirsiz), Mizan 120 / 128 / 129, Geciken Taksitler ve Taksit Kartları satırları (eski = yeni).
- Kullanıcıya etkisi (görülen): Vade Takip / Tahsilat Takvimi'nde kalem taksit kartından değil cariden gelir, Nakit Akış'ta kaynak "Taksit" yerine "Cari". Çıkarım (programda denenmedi — DOĞRULANMADI): takvimden Tahsil Et kartın taksiti yerine carinin tahsilatına götürür; taksit hatırlatmasından düşer. Para sayısı değişmiyor → ORTA.
- Kök neden: eskiden parça günü kartın KAYIT günüydü (bütün taksit vadelerinden önce) → yeni yılın şüpheli kuyruğu her zaman önce parçayı tutuyordu. Artık parça günü = taksit vadesi; kart yeni yıla kendi belge tarihiyle (≤K) taşındığı için eşit vadede kart taksiti parçadan (belge tarihi = şüpheli kayıt günü) ÖNCE sıralanıyor. Faturada / Borç Yaz'da sorun yok (yeni yıl kalemi K+1 tarihli, parçadan sonra). Aynı vadeli iki taksitten biri şüpheli, öbürü şüphesizse de aynı kök.
- En küçük düzeltme önerisi: yeni yılın şüpheli kuyruğunda (holdDoubtful) devrin şüpheli parça satırları (`devir-<yıl>-supheli-…`) eşit vadede kart taksitinden ÖNCE tutulsun (ya da parça satırının S2 belge tarihi kartın gününden sonra olmayacak biçimde — ör. parçanın kalemin kendi belge tarihini taşıması). Para çekirdeğine (borç sırası) dokunur: komşu listesine mutabakat / güvenilirlik (ders 60). Kural sorusu DEĞİL (karar metni zaten "devirli = devirsiz").

## B. Bu turun konusu 2 — önceden var olan bulgu ÖNCE-1 (AYNEN) ve kullanıcının kararı

- Veri (cari C): kart 2.000 (Kayıt 01.10.2026; 20.11.2026 / 20.01.2027, 1.000'er), şüpheli 1.000 (10.12) — pay 20.11 taksitinde.
- Devirsiz: tahsilat 20.11 taksitine (şüpheli) düşer → Yaşlandırma VG 1.000 · 31–60 600 · Şüpheli 600; cari kartı Gecikmiş 0.
- Devirli (ESKİ ve YENİ aynı): kartta yalnız 20.01.2027 taksiti taşındığından tahsilat ona düşer → VG 600 · 31–60 1.000 · Şüpheli 600; cari kartı Gecikmiş 400; takvim / Nakit Akış'ta 400 "Tahsil Edilecek Borç" (eski: gün 01.10.2026, yeni: 20.11.2026). Toplam (1.600) ve bakiye aynı.
- Kök neden: devir şüpheli taksitleri karttan 128 parçasına alıyor; yeni yılda karta gelen taksit tahsilatı artık şüpheli taksiti bulamıyor. Bu farkın kapsamı dışında, eski kodda da var → ana oturumun kararına (yeni tur mu, BİLİNEN SINIR mı). Para / kapama sırası kuralına dokunur (taksit tahsilatı devirli dosyada hangi kalemi kapatır) → KULLANICIYA SORULMALI: A) devirli dosyada karta gelen taksit tahsilatı önce kartın devirle 128'e alınmış (şüpheli) taksit parçasını kapatsın (devirli = devirsiz; öneri — F-4 = A ile aynı yön); B) kartın taşınan taksitini kapatsın (bugünkü). Uç durum seçeneği: 'Uç durum böyle kalsın (BİLİNEN SINIR)'. Yaygın programlarda: okunmadı.

ANA OTURUM YENİDEN ÜRETTİ (14.12.2026; aynı betik, t253-p345b, TZ=UTC ve Europe/Istanbul): ORTA-1 — devirli 'A 2026-11-20 in 500 account Tahsil Edilecek Borç', devirsiz 'A kart … 3. taksit (kalan)'; eski kod (t253-p345) iki TZ devirli = devirsiz. ÖNCE-1 — devirli VG 600 · 31–60 1.000, cari Gecikmiş 400; devirsiz VG 1.000 · 31–60 600, Gecikmiş 0. Karar: ORTA-1 kural sorusu değil (karar 'devirli = devirsiz') → düzeltildi; ÖNCE-1 kapama sırası → kullanıcıya soruldu (aşağıda).

S-DKP345B-1 (kullanıcıya soruldu; YANITLANDI 14.12.2026 03:49 UTC, kullanıcı AYNEN: "Önerini uygula" → A; ders 43 — devirden sonra taksit tahsilatının kapama sırası): taksit kartının (taksitler 20.11.2026 ve 20.01.2027, 1.000'er) 1. taksiti şüpheliye alınıp devredildi; yeni yılda karta 400 taksit tahsilatı girildi. Devirsiz dosyada 400 gecikmiş şüpheli 1. taksidi kapatır (Gecikmiş 0, VG 1.000 · 31–60 600). Devirli dosyada (eski ve yeni kod aynı) 400 gelecek 2. taksidi kapatır (VG 600 · 31–60 1.000; cari kartında Gecikmiş 400; Nakit Akış'ta ayrıca 400 'Tahsil Edilecek Borç'). Toplam 1.600 iki dosyada aynı. A (ÖNERİ): karta gelen taksit tahsilatı önce şüpheliye (128) alınmış taksit parçasını kapatsın — devirli = devirsiz, F-4 = A ile aynı yön. B: bugünkü gibi kalsın. C: Uç durum böyle kalsın (BİLİNEN SINIR). Yaygın programlarda nasıl: okunmadı.

## C. Önceki turun kararı (bağlam; bu turda DEĞİŞMEZ)

Önceki tur (t253-p345 → t253-p345b) kararı, KISA: S-BRLD-2 = A ve F-4 = A — devirde şüpheli devir satırı kalemlere bölünür ve her parça kendi gününü (taksit kartında taksitin vadesini) alır; devirli = devirsiz Alacak Yaşlandırma dilimleri. Toplam / bakiye / Mizan değişmez. (Karar metinleri aşağıda AYNEN.)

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
