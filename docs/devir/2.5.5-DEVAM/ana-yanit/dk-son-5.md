<!-- dk-son-5 ajanının ana oturuma gönderdiği son ileti, AYNEN (2026-12-24T18:29:56 UTC) -->

**YÜKSEK YOK · ORTA bulgu VAR (3).** Kod 6adb18b26; rapor `docs/devir/2.5.5-DEVAM/dk-son-5-rapor.md`, betikler aynı klasörde `dk-son-5/`.

**ORTA-1 — "Hesaplanmaz" kuralı payı bilinen müşteride de susuyor (K1, GERİLEME).** 4 şart: iki şüpheli kayıt + biri devirden önce yazılmış + kalanı sonra kutulu + aşağıdakilerden biri. Önceki kod hepsinde doğru, yeni kod 0 ve "ayrılamıyor" diyor:
- iki kayıt farklı oranda, ilki tamamen yazılmış: 500
- iki %20 fatura + yıl içinde ödenmiş %10 fatura, ya da ödenmiş Borç Yaz: 1.000
- iki %20 fatura + 150,02 + KDV'lik küçük %20 fatura (kuruş yuvarlaması): 1.000
- iki %20 fatura, ilk yazım 2027'de, kalan 2028'de: 1.000
- tek alacak, bir kez çıkarılıp yeniden alınmış: 500
- 2026'nın kayıtları kapanmış, 2027'nin yeni faturası 2028'de: 1.000 (5 şart)

Yedisi de 2.5.4'ün devrettiği dosyada aynı. Borç ve Kasa doğru, ama payı aldıracak yol görünmüyor. Yer: `doubtful-vat.mjs:171` carriedUnclear.

**ORTA-2 — Hücre 7 tutmuyor (K5).** 1 şart: bozuk satır. Satır kaydın tutarını aşıyorsa (500'e 600) ya da tahsilattan sonraki günlüyse ipucunda müşteri adı yok, "(S270)" yazıyor, "kaydı açıp düzeltin" diyor; oysa çalışan yol satırı silmek. Neden: `integrity.mjs:107` bütün sorunlarda figure arıyor, `doubtful.mjs:696` ":outside"da yok. v2.5.0 / 2.4.9 / 2.3.0'ın gerçek koduyla 5 sırada böyle satır oluşmadı; yalnız dışarıdan yazımla.

**ORTA-3 — Yavaş yazılan tarihte işaret sessizce kalkıyor (K4).** 3 şart: kutu önce, tarih elle, tuş arası 0,7 sn'den uzun (900 ms ile denendi). 8.000 yazıldı, pay 0 (elle 1.000); onayda KDV cümlesi yok. Gerileme değil: önceki kod 180 ms'de de kaybediyordu. Çıkış: sil, yeniden yaz. Düzeltme: `hof-accounts.js:1882`, odak tarihteyken `refresh(true)`.

**DÜŞÜK:**
- Karışık oranlı fatura silme + iade sonrası 409'un nedeni yanlış yazılıyor (4 şart, BİLİNEN SINIR önerisi).
- Yeni yılda çıkarılıp yeniden alınan kayıtta 583,33 (elle 1.000); önceki kodda da var (6 şart, BİLİNEN SINIR önerisi).
- "(doubtful_writeoff)" görünüyor; dördüncü eksi cariden söz edilmiyor.

**İddialar:** K1, K4, K5 çürütüldü · K2, K3 yukarıdaki DÜŞÜK'ler dışında dayandı · K5'in "denetim sonucu değişmez" kısmı dayandı (iki kodda aynı), kilit yolu 3 dosyada farkı kapattı · K6 denenmedi (sorgu planı dizinli) · T1 eksik: farktaki testler bu üç davranışı sınamıyor.

**Karar çelişkisi / KULLANICIYA SORULMALI:** S-MMI-5 = A faturalı alacakta payın yazılmamasını söylemiyor. İki faturası ayrı davalık müşteride biri 2026'da, öbürü 2027'de yazılıyor: A (öneri) faturası belli olanda pay hesaplansın; B BİLİNEN SINIR.

**SONRAKİ SÜRÜME (önceden de var):** iki müşteride birden bozuk satır ya da eksi 120 varsa kapı tek tek düzeltmeyi 409 ile reddediyor; yeni cümlenin yolu orada uygulanamıyor.

**DENENMEYEN:** büyük dosyada süre · Yönetim › Sistem ekranı (metin API'den) · makbuz karışımı · eksik donmuş satır, Kasa açılışı ve Kural Farkı fişi olan dosyada yazı · gerçek takvim penceresi · Windows · ayrı İstanbul TZ koşusu.

Yedek dalı `claude/ajan-255-dk-son-5`, uç 3a9321ca9.
