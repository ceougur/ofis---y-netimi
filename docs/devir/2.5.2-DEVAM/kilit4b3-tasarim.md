# KİLİT TUR 4b-3 — tasarım notu ve NASIL BOZULUR listesi (koddan ÖNCE)

Taban: t252-k4b3-taban (3905bf94b = çalışma dalı 58901d464 + KİLİT 4b-2 ucu 799841471). Dayanak: kullanıcı kararı BM-SORU-15 (S-K4B2-1 / -2 / -3 / -4 = A, 05.12.2026 03:35 UTC),
S-KS35-2 = A, S-KS35-6 = A, S-K3-1 = A, S-KLDK-2 = A, S-T2-1 = B (görev metninde AYNEN). Bu not yalnız okuma / tasarım; para kuralı YAZMAZ.

## 1. BM 1 — devirli dosyada Mahsup Et (S-K4B2-4 = A)

### 1.1 Bugünkü davranış (taban; koddan ve koşudan)
- Tek borç sırası (obligation-queue.mjs, Mahsup Et 0. adımı — 4b-2): iki belgesi yeni yıldaysa ve biri kilitli dönemdeyse tek taraflı kural (kilitli taraf yalnız KİLİT ANINDAKİ
  açığını alır; kesilen kısım `offset-cut:<id>` bağsız ödeme kalemi). Devirli dosyada ≤K belge ARŞİVDE: kuyrukta ya hiç yok (K'de kapanmış — bağ '' + arşiv başvurusu) ya da devir
  açılış kalemi (`devir-<yıl>-kalem-…` satırı) olarak var. 0. adım bu iki durumu tanımıyor: taraf yoksa mahsup düşüyor (`if (!a || !b) continue`), devir kalemi ise tarihi K+1
  olduğu için "kilitsiz" sayılıp iki taraflı uygulanıyor.
- Devir planı okuyucusu (plan-reader.mjs offsetReservations, S-T2-1 = B): ≤K belgeye ayrılan payı mahsubun GİRİLDİĞİ faturanın kapatanlarından okuyor; 4b-2'nin kuralında iki taraf
  farklı tutar alabildiği için devirli ≠ devirsiz.
- Koşu (taban, UTC; kanıt docs/kanit/2026-12-04/kilit4b2-* ve bu turun scratchpad koşusu): devir-d3-bag 2, devir-d3-tarih 3, devir-d3-mahsup 1 KIRMIZI (19 testten 13 yeşil).
  S-T2-1 = B örneği (M1): devirsiz 01.01 = 250 / 01.02 = 550 (4b-2 kuralı), devirli 01.01 = 400 / 01.02 = 550 (plan okuyucusu eski payla).

### 1.2 Kararın sayısı
S-K4B2-4 = A: ≤K belgenin K'deki netleşmesi yerinde kalır; S-T2-1 = B örneği 01.01 = 250, 01.02 = 550 (devirli = devirsiz). S-K3-1 = A (satış yönü) aynı ölçütle.

### 1.3 Tasarım
(a) Tek borç sırası, Mahsup Et 0. adımı: bir taraf ESKİ (yeni yılda yok — mahsubun o tarafı devirle '' olmuş — ya da devir açılış kalemi, `devir-<yıl>-kalem-` kimlikli satır) öbür
    taraf yeni yılın belgesiyse TEK TARAFLI kural: yeni yıl tarafı mahsubun tamamını alır; eski taraf (devir kalemi varsa) yalnız kendi açığı kadar (K'deki netleşmesi devir kaleminin
    tutarında zaten yerinde); kesilen kısım `offset-cut:<id>` bağsız ödeme kalemi (4b-2'nin kilitli kuralıyla AYNI biçim). İki taraf da eskiyse bugünkü gibi düşer (withDevir (4)).
    `withDevir` sarmalı DEĞİŞMEZ; kimlik deseni orada tanımlı sabitten okunur.
(b) Devir planı okuyucusu: ≤K belgenin payı KENDİ kapatanından — tek borç sırasının net geçişindeki Mahsup Et kapanışları (mahsup kimliği → kalem anahtarı → kuruş; sayılmayan alan
    `offsetShares`). Payı 0 olan ≤K belge için ayırım satırı yazılmaz → bağı arşiv başvurusu olur (apply.mjs 9. adımının bugünkü kuralı).
(c) Eşdeğer fikstür (test/fixtures/devir-d3-esdeger.mjs — devirli görünümü devirsizden üreten test yardımcısı): yönlendirilen satırın kimliği devrin yazdığı kalem kimliği
    (`devir-<yıl>-kalem-inv:<fatura>` / `…-kalem-line:<satır>`), mahsubun bağları apply.mjs 9. adımıyla AYNI biçimde (yok olan ≤K taraf '', elle kalem kimliğine). Önceden fikstür
    `<satır>#devir` kimliği tutuyordu — gerçek devirle AYNI DEĞİLDİ (d4a3-kuyruk testi gerçek uygulamayla ayrıca denetler).

## 2. BM 2 — kilitten sonra yazılan iadenin kart küçültmesi (S-KS35-2 = A yazma yolu + S-K4B2-3 = A)

### 2.1 Bugünkü davranış (taban; koddan + 4b-2 sondası docs/kanit/2026-12-04/kilit4b2-sonda-taban.txt)
İade KAYDEDİLİRKEN routes/invoices.mjs retarget → ownCard → ownTarget(original) = settledFor(original).open − excess (kilit körü) → kart kalanı açıktan büyükse shrinkPlan (veri tabanına
yazılır). Örnek (S-KS35-2): F 01.12 900, kendi kartı 3 × 300 (01.02 / 01.03 / 01.04) · 10.12 kart tahsilatı 300 · kilit 31.12 · 10.01 iade 300 → bugün kart 600'e iner (01.02 taksiti
kesilir), açık taksit 300 (01.04) — kararın sayısı kart 900, taksit 1–2 ödenmiş, taksit 3 (01.04) 300 açık, bakiye 300. Aynı küçülme kart tahsilatı değişince (syncOwnCard → ownCard)
ve iade Düzenle'sinde (retarget) yeniden çalışır.

### 2.2 Tasarım
(a) ownTarget = max(0, açık − fazla + legacy + KORUNAN). KORUNAN = asıl faturaya bağlı, 2.5.2'de yazılmış (İŞARETLİ) ve kilitten SONRA tarihli her etkin iadenin asıl faturaya mahsup
    edilen kısmı (settledFor(original).closers içinde iadenin cari satırının payı), YALNIZ L = bondLockOf(iadenin günü) dolu ve fatura.issue_date ≤ L iken (tek borç sırasındaki S-KLDK-2
    kuralıyla AYNI ölçü: bağın tarihi + güncel kilit zinciri). Kart, iadenin kapattığı kısmı tutmaya devam eder (kuyrukta iade bağsız tahsilat gibi en eski açık kaleme gider).
(b) retarget'in kapsayan Mevcut Borç kartı kesintisi: İŞARETLİ ve kilit kuralına giren iadede iadenin kart payını düşürmesi (coveredBy azalışı) kartı KESMEZ (bağsız tahsilat
    gibi — S-KLDK-2 = A ile aynı çizgi). trimCovers (carinin borcundan büyük kalan kart) AYNEN — carinin bakiyesi değişmezi.
(c) 2.5.1'in yazdığı iadeyi 2.5.2'de yazılandan AYIRMA: iade belgesinin ödeme alanına (invoices.payment_json — mevcut JSON alanı; ŞEMA DEĞİŞMEZ, göç yok) 2.5.2'nin yazdığı her yeni
    satıştan iadede `lockAwareReturn: true` işareti yazılır (retarget içinde, her kayıtta). Düzenle'de işaret ESKİ belgeden taşınır (yeni eklenmez): 2.5.1'in yazdığı iade Düzenle'den
    sonra da işaretsiz kalır → kart geri büyümez (S-K4B2-3 = A). İşaretsiz iade için ownTarget bugünkü formül (KORUNAN = 0) → 2.5.1'in küçülttüğü kart tahsilat / iade düzenlemesinden
    sonra OLDUĞU GİBİ kalır.
(d) İade iptali: iptal edilen iade KORUNAN'a girmez; kart zaten küçülmemişti (işaretli) → değişmez; 2.5.1 iadesinde bugünkü gibi kayıtlı taksitlere geri büyür (iade yok oldu).
(e) Açılış onarımı (repairOwnCards — iade geri ödemesiyle büyümüş kart): kendi hedef hesabı var; kural yalnız `left ≤ before` iken keser — korunan kartta left > before olduğundan
    atlanır (koşuyla denetlenir; dosya sınırı gereği formülüne dokunulmaz).

## 3. NASIL BOZULUR (testler buradan)
| # | Durum | Beklenen (karar) | Nerede denenir |
|---|---|---|---|
| 1 | Satış yönü, S-K3-1: K'de kapanmış satışa Ocak'ta Mahsup Et (devirli) | devirsizle aynı; ≤K satış kapanışı yerinde | devir-d3-mahsup / bag / tarih |
| 2 | Alış yönü, S-KS35-6 / S-K4B2-1 örneği | 01.02 Gecikmiş 550, bakiye 550, S1 250 · S2 150 · Verilen Avans 150; devirli = devirsiz | yeni kalıcı test (iki yön, iki TZ) |
| 3 | S-T2-1 = B örneği (M1) | 01.01 = 250, 01.02 = 550 (BM-SORU-15 (4)) | devir-d3-mahsup |
| 4 | Mahsubun iki belgesi de ≤K (arşivde) | withDevir (4): düşer — bugünkü | devir-d3-mahsup M-örnekleri |
| 5 | Mahsup K'den ÖNCE (≤K) | arşivde, yeni yılda yok — bugünkü | devir-d3-mahsup |
| 6 | Aynı gün iki belge (K'de) | tarih ≤ L ölçüsü; sıra değişmez | devir-d3-tarih (a) |
| 7 | İki belge de kilitli, mahsup kilitten sonra (S-K4B2-2 = A) | bugünkü davranış (yalnız girilen taraf ölçülür) | yeni kalıcı test |
| 8 | Kilitten sonra iade, taksitli faturanın KENDİ kartı (S-KS35-2) | kart 900, taksit 3 300 açık (01.04), bakiye 300 | yeni kalıcı test |
| 9 | Aynı, ardından kart tahsilatı DÜZENLENİR (ayırt edici adım) | kart 90.000 kalır (yamasız 60.000'e iner) | yeni kalıcı test |
| 10 | İade Düzenle (tutar 300 → 200) / iptal | kart küçülmez / değişmez | yeni kalıcı test |
| 11 | Kilitten ÖNCE iade (20.12) | bugünkü: kart 600 | yeni kalıcı test |
| 12 | Kilit kaldırılır / geri alınır sonra tahsilat düzenlenir | kural düşer (L = ''), kart bugünkü gibi küçülür | yeni kalıcı test |
| 13 | 2.5.1'in GERÇEK koduyla yazılmış iade (S-K4B2-3 = A) | kart 600 kalır; tahsilat / iade düzenlemesinden sonra GERİ BÜYÜMEZ; eski ↔ yeni fark 0 | 2.5.1 verisi testi (surumler.mjs) |
| 14 | Sil + aynı tutarla yeniden gir (iade) | yeni iade 2.5.2'de → işaretli → kural | 10 ile birlikte |
| 15 | Devri Geri Al + yeniden devir / Devri Yenile / Geri Yükle | plan okuyucusu aynı payı okur (devirli = devirsiz) | devir-d4a3-kuyruk, d4a7, kilit2-devir komşuları |
| 16 | İki şirket | işaret belge başına; kilit şirket ayarından | komşu (şirket testleri) |
| 17 | Kilit iadeden SONRA konur (iade 2.5.2'de, kilit sonradan) | tarih + güncel kilit: kural sonraki yeniden hesapta uygulanır (kart geri büyür) — kilidin konması kartı kendiliğinden yeniden hesaplamaz | rapor: KULLANICIYA SORULMALI (uç) |

## 4. Ders 59 — hangi yanlış kod bu testi geçerdi?
- M1 (S-T2-1 = B) 01.01 = 250: "payı girilen faturanın kapatanından oku" → 400 (kırmızı); "devir kalemini iki taraflı say" → 400; "mahsubu düşür" → 400 / 01.02 farklı. Ayırt eder.
- Alış örneği 550 / S2 150: "alış yönünü atla" → S2 300 açık (kırmızı); devirli ↔ devirsiz karşılaştırması iki yönde ayrı veriyle.
- Kart 90.000: "yalnız iade kaydında atla" → tahsilat düzenlemesinde 60.000 (kırmızı); "iade kartın son taksitini öder" → taksit 3 ödenmiş, taksit 2 açık (kırmızı); "kilit duyarlılığı yok
  (her iade korunur)" → kilitten önce iade testinde 90.000 (kırmızı, #11); "işaret yok sayılır" → 2.5.1 verisinde kart büyür (kırmızı, #13); "< ↔ ≤" → iade günü = kilit günü verisinde fark.
