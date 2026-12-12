# P0 — Dönem Kilidi hızı (İLK İŞ) — GİRDİ (AYNEN; üretici docs/devir/2.5.3-DEVAM/girdi-uret.py)

## 1. Planın ortak kuralları (C.0) — docs/devir/2.5.3-PLAN-TASLAK.md satır 182–190

### C.0 Her pakette ortak kurallar (görev metnine AYNEN)
- AJAN KOŞAR, yalnız: değişen alanın testleri; eski kodda kırmızı (ders 7; eski kod AYRI kopyada — ders 23 / 51); para çekirdeğinde 3–5 mutant.
- AJANA VERİLMEZ (ana oturum / CI): tam `npm test`, uçtan uca yığını, komşu taraması, ikinci saat diliminde geniş koşu, tohum / mutabakat,
  kâhin karşılaştırması, gerçek veri, hız ölçümü.
- ANA YANIT ≤ 90 dk: düzeltme + çekirdek testler + eski kod kırmızısı commit'lenip yedek dalına (`claude/ajan-253-<ad>`) gönderilir; ana oturum o
  commit'ten yeniden koşuya paralel başlar; kalan maddeler süre hedefiyle; gerekince "bitir ve raporla" (ders 46).
- Model / efor: kuruluş modeli sınıfı, efor high (BM-SORU-45); worktree yalıtımı; her tur yeni ajan (ders 46).
- Ders 5 / 40: kâhin ve program aynı elden kural almaz — beklenen sayı kullanıcı kararından, 2.5.1'in (v2.5.1 = 2525b2f98) ya da 2.5.2'nin gerçek
  kodundan ya da kodu görmeyen kâhinden.

## 2. Planın paket bölümü — docs/devir/2.5.3-PLAN-TASLAK.md satır 238–248

**P0 — Dönem Kilidi hızı (İLK İŞ)**
- Amaç: kilit değişiminde yalnız durumu değişen kartlar, açılışta kilit değişmediyse hiçbir kart yeniden kurulsun.
- B: 268 (+ 159'un tohumlu eşdeğerlik iskeleti).
- Alan: `server/routes/invoices.mjs` (relockOwnCards, ownCard, lockKeptReturns), `server/routes/ledger.mjs` (relockCards çağrısı),
  `server/app.mjs` (openRepairs).
- Beklenen: 2.5.2 son adayının KENDİ para sonucu (eşdeğerlik: her kart, gecikmiş, bakiye birebir); hız tabanı BM-HIZ-K8-1 (kilit 0,3–5 sn,
  açılış 14–16 sn — ana oturum ölçer).
- Ajan: eşdeğerlik testi (kilit ileri / kaldır / yeniden koy / açılış; 2.5.2 kodunda kart sayacıyla kırmızı), 3 mutant (yeniden kurulmayan
  değişmiş kart; açılışta atlanan değişmiş kilit; yanlış küme).
- Ana yanıt ≤ 90 dk; toplam 3–6 saat.
- Bağımlılık: yok. Çakışma: P1, G1 (invoices.mjs) — aynı anda koşmaz.

## 3. Çakışma tablosu — docs/devir/2.5.3-PLAN-TASLAK.md satır 347–360 (bilgi için; başka paketin dosyasına dokunma)

### Çakışma tablosu (aynı dosya → aynı anda koşmaz)
| Dosya / alan | Paketler |
|---|---|
| `server/routes/invoices.mjs` (kart kurma, Kapatanlar) | P0, P1, G1, GÖ-1 |
| `server/lib/migrations.mjs` (göç numarası ana oturumdan) | P1, P6b, GÖ-1 |
| `server/routes/ledger.mjs` | P0, P3b, GÖ-1 |
| `server/lib/devir/preflight.mjs`, `iletiler.mjs` | P2, P3b (kilit iletisi devir sözlüğündeyse — DOĞRULANMADI), GÖ-1 (S-PG-9) |
| `server/lib/devir/renew.mjs`, `apply.mjs`, `report.mjs` | P2 (renew), P4a (üçü), P3a (report), P5b (apply) |
| `server/routes/tax.mjs`, `client/assets/hof-tax.js` | P2, P9 |
| `server/routes/report-center.mjs` | P4b, P6a, P10, GÖ-1 |
| `server/routes/doubtful.mjs` | P7, P11 |
| `server/routes/accounts.mjs`, `client/assets/hof-accounts.js` | P4b (silme denetimi), G1, P11, GK1, GÖ-1, GÖ-2 |
| `tools/kanit.mjs`, `ci.yml`, kaynak tarayıcı testler | P00 (yalnız) |
| kâhin dizinleri (`test/bagimsiz/**`) | KB-1, KB-2, KB-GÖ (ayrı alt dizinler; ana oturum sırayla birleştirir) |

## 4. Maddelerin — docs/2.5.2-IS-LISTESI.md B bölümü (satır numarasıyla)

### B 268
- [2.5.3'E — İLK İŞ; S-HIZ-K8-1 = B (11.12.2026 15:54 UTC, 5 dk yetkisiyle); D BM-HIZ-K8-1, BM-SORU-43] Dönem Kilidi'ne göre kart yeniden kurma, kilit her değiştiğinde ve program her açıldığında kilit altında yazılmış iadesi olan BÜTÜN taksitli faturaları baştan kuruyor: 100 bin satırlık deneme verisinde (742 fatura) kilit değişimi ~27–34 sn (program yanıt vermiyor; önceki aday 0,3–5 sn), açılış ~44–59 sn (önceki 14–16 sn); para doğru. 2.5.1'den gelen dosyada sıfırdan başlar, her böyle fatura ~40 ms ekler. 2.5.3: yalnız durumu değişen kartlar yeniden kurulur, açılışta kilit değişmediyse iş yok; eşdeğerlik testi (para sonucu birebir) + olc-k8 önce / sonra (ana yedek dalı yedek-ana/d2/aday3/olc-k8.mjs). Teslim notunun BİLİNEN SINIRLAR'ına (ölçülen sayılarla).

### B 159
- (28.11 00:40 UTC; kilit paketi tur 1; 20.11 kuralı) eski kilit yolu fikstürü yerine v2.5.0 gerçek verisiyle fikstür; açık tutardan büyük mahsubun kuyruk girdisi testi; kilitsiz eşdeğerlik için tohumlu rastgele karşılaştırma.

## 5. İlgili soru / karar kayıtları — docs/2.5.2-IS-LISTESI.md C ve D bölümleri (satır numarasıyla)

### Satır 380
- S-HIZ-K8-1 — SORULACAK (11.12.2026 15:47 UTC; turun son iletisinde; D BM-HIZ-K8-1) → SORULDU (15:47 UTC turun son iletisinde) → YANITLANDI (11.12.2026 15:54 UTC, 5 DK YETKİSİYLE — kullanıcı 5 dk içinde yanıt vermedi) = B (öneri; D BM-SORU-43) — hız kabul ölçümü (ders 53 (a)) son iki düzeltmenin (S-UD4586-3 / -4 = A) getirdiği büyük bir yavaşlama buldu: Dönem Kilidi'ne göre kart yeniden kurma, kilit her değiştiğinde ve program her açıldığında, kilit altında yazılmış iadesi olan BÜTÜN taksitli faturaları baştan kuruyor. 100 bin satırlık deneme verisinde (742 böyle fatura): kilit değişimi ~0,3–5 sn → ~27–34 sn ve o sürede program yanıt vermiyor; açılış ~14–16 sn → ~44–59 sn. Para sayıları doğru. 2.5.1'den gelen dosyada böyle iade YOK (2.5.1 işareti yazmaz — denetlendi): güncellemede yavaşlama sıfırdan başlar, 2.5.2'de kilitli döneme yazılan her taksitli fatura iadesiyle büyür (fatura başına ~40 ms; 100 fatura ≈ 4 sn). SEÇENEKLER: A — şimdi düzelt: yalnız durumu değişen kartlar yeniden kurulur, açılışta kilit değişmediyse iş yok (para sonucu birebir aynı olmalı — eşdeğerlik testi; bedeli ~4–5 saat: düzeltme + dar kontrol + fark testi ve tohumların yinelenmesi; aday kapısı henüz başlamadı, kapı tekrarı yok; teslim ~akşama kayar); B — 2.5.2'de BİLİNEN SINIR, 2.5.3'ün İLK işi (S-BITIS-1 = A'nın kendi kuralı: hız turu açılmaz) — ÖNERİ; C — uç durum böyle kalsın (kalıcı BİLİNEN SINIR). 5 dk yetkisi UYGULANIR (para / KDV kuralı değil; öneri B kullanıcının S-BITIS-1 = A kuralının kendisi): 5 dk içinde yanıt yoksa B ile ağır aday kapısı f7beac70c'de başlar; kullanıcı sonra A derse kapı yeni adayda yeniden.

### Satır 852
- BM-HIZ-K8-1 (11.12.2026 15:47 UTC; ana oturum; ders 53 (a) — değişen her yol büyük veride önce / sonra): aday 3 (f7beac70c) hız duman ölçümü (olc-k8.mjs, N=3, temiz-100k TAZE kopya, TZ=UTC, özel ölçüm kilidi, yük başta 1,06 / 1,18 — geçerli; kanıt ana yedek dalı 5cf476386 yedek-ana/d2/aday3/hiz-duman/). TABAN (t252-ud4586-taban = 1289379b6'nın kodu) → YENİ (medyan ms; olay döngüsü en çok): açılış (ilk / ikinci) 14.142 / 16.182 → 58.996 / 43.861; kilit ileri 5.010 (döngü 13) → 26.880 (döngü 27.313); kilit kaldır 327 (9) → 29.733 (31.055); kilit yeniden koy 5.007 (12) → 33.807; kilitli taksit tahsilatı (K8) 770 → 875; kart görünümü / kart listesi / cari kartı aynı civarda. KÖK NEDEN (koddan, ölçülmedi — profil yok): relockOwnCards (ud4586d; kilit değişiminde ledger.mjs relockCards ve açılışta app.mjs openRepairs) işaretli iadesi olan HER taksitli faturada ownCard + lockKeptReturns'ü durumu değişmese de koşuyor; veride 2.332 işaretli iade → 742 fatura (~40 ms / fatura), tek işlemde, olay döngüsü kilitli. GERÇEK KURULUMDA (ders 14): v2.5.1 kaynağı 'lockAwareReturn' yazmaz (grep 0; işaret KİLİT 4b-3 bd3368dfb'den, yalnız 2.5.2'nin yeni iadesi) → 2.5.1'den güncellenen dosyada işaretli iade 0, yavaşlama sıfırdan başlar ve kilitli döneme yazılan her taksitli fatura iadesiyle büyür (deneme verisinin 742'si üreticinin her iadeyi kilit altında yazmasından — gerçek dağılım bilinmiyor). Bu ölçüm önceki turlarda YAPILMADI (ud4586d / e için hız betiği yoktu; olc-k.mjs kilit isteğini süreye almıyordu) — ana oturumun açığı, kapıdan önce yakalandı. ADAY KAPISI SON DALGADA gereği ağır kapı S-HIZ-K8-1'in yanıtına (ya da 5 dk yetkisine) kadar BAŞLAMAZ.

### Satır 853
- BM-SORU-43 (11.12.2026 15:54 UTC; 5 DK YETKİSİYLE — S-HIZ-K8-1 15:47 UTC soruldu, 5 dk içinde yanıt yok): S-HIZ-K8-1 = B (öneri) — kullanıcının S-BITIS-1 = A kuralının kendisi (hız turu açılmaz). (1) Program DEĞİŞMEZ; yavaşlama 2.5.2'de BİLİNEN SINIR (teslim notunda ölçülen sayılarla), 2.5.3'ün İLK işi (iş listesi B). (2) Kullanıcı dönünce özetlenir; A derse düzeltme turu + kapı yeni adayda yeniden (bedeli ~4–5 saat + kapı). (3) Ağır aday kapısı ŞİMDİ başlar.

### Satır 862
- BM-KAPI-A3-HIZ (11.12.2026 18:38 UTC; ana oturum; hız kabul ölçümü ABBA, ders 47 / 52 / 53; hiz-k8.sh + olc-k8.mjs; yeni fef57a73a, taban t252-ud4586-taban = 93335e958; temiz-100k'nın taze kopyası, kilitli döneme yazılmış 200 iade (işaretli 2532), özel ölçüm kilidi, her koşu en çok 30 dk; kanıt ana yedek dalı yedek-ana/d2/aday3/hiz-k8-fef57a73a/ (11f830eea, e10e8edaa)): dört koşu GEÇERLİ (başta yük ≤ 2; iade kabul 200 / 200; dış süreç yok). Medyanlar taban 1 / 4 → yeni 2 / 3: kilit ileri 5.007 / 5.008 → 31.943 / 35.368 ms; kilit kaldır 331 / 345 → 41.426 / 41.403 ms; kilit yeniden koy 5.006 / 5.007 → 39.946 / 40.806 ms (olay döngüsü süre boyunca dolu — program yanıt vermiyor); açılış boş 14.781 / 13.813 → 53.062 / 50.168 ms, işaretli 15.670 / 15.878 → 52.503 / 57.967 ms (+37–42 sn); iade yazma 123 / 118 → 135 / 123 ms; kart görünümü 26 / 28 → 30 / 37 ms; kart listesi 1.213 / 1.063 → 1.100 / 1.126 ms; cari kartı 63 / 68 → 52 / 64 ms; kilitli karta tahsilat 785 / 779 → 819 / 947 ms (+~0,1 sn); açılıştan sonra kart görünümü 27 / 26 → 76 / 77 ms. HÜKÜM: kilit değişimi ve açılış S-HIZ-K8-1 = B (BM-SORU-43) gereği BİLİNEN SINIR — hız turu AÇILMAZ; teslim notuna ölçülen sayılar yazıldı (32–41 sn; açılış +37–42 sn). NOT (açıklık): soruda duman ölçümüyle '~30 sn' yazılmıştı, ABBA kilit kaldırmada 41 sn verdi — aynı sınıf, kullanıcıya söylenir. Değişen öbür yollar (iade yazma, kart, liste, cari kartı) tabana yakın; kilitli karta tahsilat +~0,1 sn ve açılıştan sonra kart görünümü +50 ms — BM-HIZ-D2 ('bu civarlardaysa düzeltme yapmayalım') sınırında, KABUL. Aday 3 kapısı TAMAM: dar, tam test 7.866 / 7.866, kâhin iki TZ 0 fark, uçtan uca 1.584 / 1.584, d3 birebir, ekran yürüyüşü, hız.
