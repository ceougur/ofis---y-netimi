YÜKSEK / ORTA bulgu VAR (ikisi de M3'te, `settleCovers` / `coverSettled`; ikisi de TESTTE. Programda karara aykırı davranış BULUNMADI; M1, M2, M4 temiz.)

**B1 — ORTA (yalancı kırmızı kaldı).** İptalde model yalnız KENDİ kestiği kartları programla uzlaştırıyor; ölçü iptalden sonra okunduğu için fazlayı yanlış karta yazınca öbür kart uyuşmaz kalıyor.
Şart 4: (1) iki+ açık Mevcut Borç kartı, (2) Alacak Yaz (ya da borçtan büyük alacak), (3) kart seçmeden tahsilat, (4) fatura iptali.
En küçük örnek: satış 1.000 (2 taksit, kart A), satış 500 (2 taksit, kart B), fatura 1.000, Alacak Yaz 400, tahsilat 300, fatura iptal → bakiye 800. Elle: tahsilatın 100'ü A'da, 200'ü B'de; ölçü 900 + 300, fazla 400; en yeni karttan: B 500 → 200, A 1.000 → 900. Program A 900 / B 200 (doğru); motorun kendi `settleCovers` kaynağı A 1.000 / B 200 → KIRMIZI.
Sıklık (rastgele kısa diziler, gerçek program): kart kesen 90 iptalin 6'sı (eski model 15'i). Bir kısmında ayrı neden var görünüyor (örnekten okudum, ayrıca ölçmedim): iptalde KAPANAN kartın (S206) kart dışına çıkan borcu da para çekiyor, `coverSettled` bunu saymıyor.
**B2 — YÜKSEK (görev metninin tanımıyla: yanlış program gözden kaçar; bugünkü programda böyle bir hata YOK).** `coverSettled` toplam kesintinin yarısına kadar eksik kesen programı, hiç tahsilat olmasa da benimsiyor; oysa dayanağı "kesilen borç para çeker"dir, çekilecek para yoksa fark 0 olmalı.
Şart 3: iki+ açık kart, Alacak Yaz, fatura iptali. Örnek: B1'in tahsilatsızı → doğrusu B 100. Yarım kesen program B 300, 1 kuruş eksik kesen B 100,01: motor ikisine de YEŞİL. Eski motor ikisini de yakalardı (birebir karşılaştırıyordu).
Kalıcı testlerden c7b-tur3-kart-250 (9) ve kart-kalan-sinir-255 (34) de çok kartta yarım kesen programda yeşil: bu yolu tutan başka test bulmadım.
Yer (ikisi): test/mutabakat/motor.mjs:233, 820-828 (çağrı 497, 1097); test/mutabakat-model-255.test.mjs:143 yarım kesmeyi "doğru" diye sabitliyor.
En küçük düzeltme (DENENMEDİ): `rows`a bütün açık kartlar girsin; carinin kart seçmeden alınmış parası yoksa birebir; varsa ve tutmuyorsa programın sayısı benimsensin ama "karşılaştırılamadı" diye SAYILIP raporda yazılsın (ders 62). Denediğim ara kural (net fark ≤ min(yarı, tahsilat)) yalancı kırmızıyı 61'de 5'ten 3'e indirdi, sıfırlamadı.

**Hükümler:** M1 TEMİZ (H1, H2 gerçek Mizan'da tuttu) · M2 TEMİZ (kart kesen 137 iadede yeni model 0 kırmızı, eski 50) · M3 B1 + B2 · M4 TEMİZ (coverCuts 60.000 girdi, doubtfulModelOf 40.000 dizi; M1 dalı dışında fark 0).
Hücreler gerçek programda: H1 1.200 / −1.200 / −700 / 1.900; H2 0 / 0 / −1.900 / 1.900 (karşılık önce, tahsilat geriye tarihli); H3 1.140 ve 60, bakiye 928,30; H4 300.

| Bozuk program | Yeni motor | Eski motor |
|---|---|---|
| a çok kart ölçüsü yok | yakalar (dizilerde iade 18 / 32) | 5 / 32 |
| b en eski karttan | yakalar (motor koşusu, işlem 31) | yakalar (işlem 31) |
| c iadede küçülme yok | yakalar (işlem 31) | yakalar (işlem 31) |
| d iptalde küçülme yok | yakalar (iptal 23 / 40) | 23 / 40 |
| e iptalde yarısı | KISMEN (8 / 43) | 24 / 43 |
| e2 yarısı, yalnız çok kartta | KISMEN (5 / 41) — B2 | 20 / 41 |
| h çok kartta 1 kuruş eksik | KAÇIRIR (0 / 15) — B2 | 8 / 15 |
| i iptalde en eski karttan | yakalar (16 / 40) | 18 / 40 |
| f 644 çözümü yok; g 1 kuruş eksik | yakalar (tohum 42 işlem 213: beklenmeyen 409) | koşulmadı |
Eski motorun sayılarına kendi yalancı kırmızıları karışıktır.

**Tohumlar:** 21–28 8 / 8 yeşil (600 işlem, her işlemde doğrulama). DİKKAT: bu koşular M2 / M3'ü az sınıyor; tohum başına 0–4 kart kesintisi var (21'de sayaç yoktu), 8 tohumda çok kartlı iptal kesintisi 1. Bu yüzden a, d, e, e2, i tek tohumluk motor koşusunda da yeşil kaldı (h süre sınırına takıldı, belirsiz); tablodaki paylar kendi dizilerimden.
**Kalıcı test:** 8 gün (yıl / ay sonu, 29 Şubat, 23:58, 00:01) × 2 saat dilimi 16 / 16; tam dosya Istanbul / UTC / New York 6 / 6; bozuk a, b, c, f, g'de kırmızı (dişi var). Satır sonu ya da dosya yolu okumuyor.
**Karar çelişkisi:** S206, S226, S234, S-C5C-4, K6 eki ile çelişki görmedim (iş listeleri ve C7B §16.4 arandı, baştan sona okunmadı).
**SONRAKİ SÜRÜME:** yok. **DOĞRULANMADI:** B1'in motorun kendi rastgele koşusunda çıkması (hedefli 10 tohumda çok kartlı iptal kesintisi yalnız birinde oldu, yeşildi).
**DENENMEYEN:** Windows; f / g'de eski motor; komşu iki testin i ve e bozuklarında (h'de ikincisi de) koşusu; tahsilatı doğrudan karta yazılmış kartlarda diziler; 5.000 işlemlik koşu.
Betikler ve ham çıktı: `docs/devir/2.5.5-DEVAM/dk-motor-255-betik/`.
