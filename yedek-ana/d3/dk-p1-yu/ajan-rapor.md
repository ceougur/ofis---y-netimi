# DAR KONTROL P1 — rapor (iade – taksit kartı ailesi P1…P1e; fark c030d1351..t253-p1e = d5a3d8524)

SÜREN KOŞU: (yok — bütün koşular bitti)

## SONUÇ
KARARA AYKIRI ya da GERİLEME bulgusu VAR: iki YÜKSEK (BULGU 1 — KS41-3 tabanının kartta bıraktığı, kart seçilmeden alınan parayla ödenmiş taksit WhatsApp / 'eski anlam' gecikmişte müşteriye "Vadesi geçen 300" diye gidiyor; BULGU 2 — kilitli iadenin kesim kaydı 2.5.3'ün kendi yazdığı dosyada ve göç 68'de farklı taksite yazılıyor, aynı geçmiş 1.300 / 1.000 Gecikmiş Borç veriyor) ve bir ORTA (BULGU 3 — kilitli iadenin kapsayan kartta hangi taksiti kapattığı kilidin varlığına göre değişiyor; Gecikmiş Borç kilitliyken 600, kilit kalkınca 300; KS41-2 = B'nin '15.03 gecikmiş 300' örneğiyle ilk vade 15.01 ise çelişir). Bakiye, kart Toplam / Kalan, 700 reddi (KS41-2 = B), S-P1C-1 = B (900 → 600 → 900), KS41-1 = B (iade açığı 0) ve kapalı karta yeni tahsilat reddi (KS41-5 = A) kararlarla uyumlu; motor yeni kodda 8 + 1 tohumda 0 uyuşmazlık verdi. BULGU 2 ve 3 ders 43 sorusu içerir (kapama sırası) — yanıta kadar ne kâhinde ne kodda kesinleşmemeli; BULGU 4 (kapalı kartta var olan tahsilatın büyütülmesi) ORTA / uç.

## BULGU 1 — GERİLEME, YÜKSEK: KS41-3 = A'nın kartta bıraktığı (yalnız kart SEÇİLMEDEN alınan parayla ödenmiş) taksit, kartın kendi hesabında ÖDENMEMİŞ sayılıyor → carinin 'eski anlam' gecikmişi ve WhatsApp ekstre metni müşteriye "Vadesi geçen: 1 taksit, 300,00 TL" yazıyor (bakiye −300, müşteri alacaklı)
- Dosya: `server/routes/invoices.mjs` ownCard (floor / cardMoneyPaid — kart Toplam'ı bağsız parayla ödenmiş payın altına inmez) + kartın kendi hesabı (`server/routes/plans.mjs` özet `totals.overdue` / `next` — yalnız kartın kendi tahsilatını sayar) → `server/routes/accounts.mjs` (cari kartı `totals.overdue` 'ESKİ anlam', waFacts) → `server/routes/whatsapp.mjs:145` (overdue = account.totals.overdue) ve `:88` ("Vadesi geçen: … taksit"); `server/lib/whatsapp/queue.mjs:145` overdueOf (Ödeme Hatırlatma eleme) aynı alanı okur.
- Betik: `docs/kanit/2026-12-21/dk-p1/gecikmis.mjs`; çıktı `gecikmis-{c030,p1e}-{UTC,Istanbul}.json` (iki saat diliminde aynı).
- Veri (kilit YOK — karar örneğinin D'siz hâli): F 01.12.2026 900 (3 × 300: 01.02 / 01.03 / 01.04.2027), 10.12 kart SEÇİLMEDEN 300, 10.01 tam iade.
  | hücre | c030d1351 | t253-p1e |
  |---|---|---|
  | G1 (okuma 05.04.2027) kart | Toplam 0 | Toplam 300 / Ödenen 300 / Kalan 0 (taksit 01.04 300, accountPaid 300) |
  | G1 cari kartı totals.overdue / adet (WhatsApp'ın okuduğu) | 0 / 0 | **300 / 1** |
  | G1 WhatsApp ekstre (POST whatsapp/targets) | overdue 0, next yok, metinde gecikmiş satırı yok | **overdue {1, 300}, next 01.04 300, metin "Vadesi geçen: 1 taksit, 300,00 TL"**, bakiye −300 |
  | G2 (okuma 02.02.2027) WhatsApp next | yok | **01.04.2027 300** (müşteri borçlu değil) |
  | G3 kilit 31.12 → iade → kilit kaldırılır (02.02) | 0 / 0 | **300 / 1**, metin "Vadesi geçen: 1 taksit, 300,00 TL" (taksit 01.02 accountPaid 300) |
  | G4 eşi (10.12 KARTTAN 300) | 0 | 0 (doğru — kartın kendi tahsilatı) |
  | ekrandaki 'Gecikmiş Borç' (overdueDebt, tek borç sırası), Cari Listesi, kart penceresi, Geciken Taksitler, Alacak Yaşlandırma | 0 | 0 (doğru) |
- Hücre matrisinde aynı sınıf: `hucre-*.json` — A2 (kilit kalkar) × bağsız 300 hücrelerinin hepsinde carinin totals.overdue c030 0 → taban ve p1e 100 / 300 (karsilastir-UTC.txt '*' satırları).
- Karar metni: KS41-3 = A AYNEN "kilit yokken küçültme kartın açığını aşarsa ödenmiş taksit kartta kalır: Toplam 300 / Ödenen 300 / Kalan 0" — "para sayıları her okumada aynı". Kart penceresi Kalan 0 diyor; aynı karttan müşteriye "vadesi geçen 300" gidiyor → para sayısı okumaya göre değişiyor; c030'da (B) yoktu. Karar bunu açıklamıyor.
- Kök neden: KS41-3 tabanı (cardMoneyPaid = tek borç sırasında taksiti kapatan para, bağsız dahil) kartın Toplam'ını bağsız paranın payı kadar yukarıda tutuyor; kartın KENDİ hesabı (plan.totals, plan.next — WhatsApp ve 'eski anlam' gecikmiş bunu okur) bağsız parayı saymadığı için o taksiti açık ve vadesi geçmiş görüyor. Kart tahsilatlı eşte (G4) sorun yok.
- En küçük düzeltme önerisi: (a) WhatsApp / Ödeme Hatırlatma'nın gecikmiş ve 'Sıradaki taksit' alanı KS41-3 tabanlı kartta tek borç sırasından (kart penceresi / overdueDebt ile aynı) okunsun; ya da (b) tabanın tuttuğu bağsız pay kartın kendi hesabında 'cari tahsilatıyla ödendi' sayılsın (S50 payı gibi). Ödeme Hatırlatma'nın otomatik gönderiminde aynı alan (queue.mjs overdueOf) — DOĞRULANMADI (bağlantı kurmadan önizleme koşulmadı), aynı kök nedenden beklenir.

## BULGU 2 — GERİLEME (v2.5.1 kâhinine ve c030'a göre) / iç tutarsızlık, YÜKSEK: kart SEÇİLMEDEN alınmış para kartın ilk taksitini kapatmışken kilit altında yazılan iadenin KESİM KAYDI, 2.5.3'ün kendisinde (captureHeld — tek borç sırası) ve göç 68'de (held-replay — kartın kendi tahsilatları) FARKLI taksite yazılıyor → aynı işlem geçmişi 2.5.3'te yazılınca Gecikmiş Borç 1.300, 2.5.2'de yazılıp güncellenince (ve v2.5.1'de, c030'da) 1.000
- Dosya: `server/routes/invoices.mjs` captureHeld (kayıt = o anda tek borç sırasında iadenin kapattığı taksitler — bağsız para önce en eski taksiti kapatmış sayılır) ↔ `server/lib/held-replay.mjs` replay (havuz yalnız kartın kendi tahsilatları; bağsız para yok → kayıt en eski taksitten). v2.5.1 de kartı kendi tahsilatına göre en eski açıktan keserdi.
- Betik: `docs/kanit/2026-12-21/dk-p1/goc.mjs` (aynı işlemler dört yoldan: v2.5.1 yazar+okur = kâhin; v2.5.2 yazar → t253-p1e açar = göç 68; t253-p1e yazar = yerli; v2.5.2 yazar → c030d1351 açar); döküm `goc-karsilastir.py`, çıktı `goc-fark-UTC.txt` = `goc-fark-Istanbul.txt` (iki saat diliminde AYNI), ham `goc-{v251,goc,yerli,c030}-{UTC,Istanbul}.json`.
- Veri S3: D 11.12.2026 1.000 (yeni) · F 01.12 900 = 3 × 300 (01.02 / 01.03 / 01.04.2027) · 10.12 kart SEÇİLMEDEN 300 (F'nin t1'ini kapatır) · kilit 31.12 · R1 10.01 (300) · R2 20.01 (300) · R1 iptal.
  | okuma | v2.5.1 (kâhin) | göç (v2.5.2 → p1e) | c030 (v2.5.2 → c030) | **yerli (p1e yazdı)** |
  |---|---|---|---|---|
  | kayıt R1 / R2 | — | 01.02 / 01.03 | — | **01.03 / 01.04** |
  | 15.02 Gecikmiş Borç | 1.000 | 1.000 | 1.000 | 1.000 |
  | 15.03 Gecikmiş Borç (ekrandaki, tek borç sırası) | **1.000** | **1.000** | **1.000** | **1.300** |
  | 15.03 açık taksit | 01.04 | 01.04 | 01.04 | **01.03** |
  | kilit kaldırılınca (15.03) Gecikmiş Borç | 1.000 | 1.000 | 1.000 | **1.300** (açık 01.03) |
  Bakiye her yolda 1.300; F açığı 300.
- S1 / S5 (bağsız 300, bir / iki iade, iptal yok) — kilit kalkınca kartta kalan taksit: v2.5.1 = göç = c030 → 01.03 (S1) / 01.04 (S5); yerli → **01.02** (BULGU 1'in 'eski anlam' gecikmişi de yalnız yerlide: S5 0 ↔ 300).
- Kart tahsilatlı (S4) ve bağsızsız (S2 hayalet7) hücrelerde dört yol aynı kaydı / sayıyı veriyor (hayalet7 1.300 = v2.5.1 — ailenin testinin hücresi doğru).
- Karar metinleri: plan P1 "Beklenen: … v2.5.1'in GERÇEK kodu"; S-DKUD4586E-1 (2.5.3'te öneri A) "kalan iade 2.5.1'deki gibi yazıldığı anda kestiği taksite bağlı kalır"; F-5 = A "güncelleme kesimi olay sırasından yeniden kurar → … (2.5.1 ile aynı)". Göç 2.5.1 ile aynı; 2.5.3'ün kendi yazdığı kayıt 2.5.1'den ve göçten ayrılıyor. Öbür yandan S-KS35-2 = A "iade L itibarıyla açık kısmı en eski taksitten kapatır" (L'de t1 bağsız parayla kapalı → R1 t2'yi kapatır — kilit dururken iki yol da bunu gösteriyor); ayrılık KAYDIN ne olduğunda (iade iptali / kilit kaldırma sonrası).
- Kök neden: kesim kaydının iki üreticisi aynı tanımı kullanmıyor — captureHeld bağsız paranın S50 / S101 payını taksite yazılmış sayan tek borç sırasından okuyor; held-replay (ve v2.5.1'in kart kesimi) yalnız kartın kendi tahsilatlarını sayıyor.
- KULLANICIYA SORULMALI (ders 43 — kapama sırası; iki kararın kesişimi): 'kesim kaydı' bağsız paranın kapattığı taksiti atlasın mı?
  - A (ÖNERİ — plan ve F-5 = A metniyle uyumlu): 2.5.1'deki gibi kartın kendi tahsilatına göre (göç ile aynı) → S3 15.03 Gecikmiş Borç 1.000, açık taksit 01.04; S1 kilit kalkınca kartta 01.03 kalır.
  - B: tek borç sırasındaki gibi (bugünkü yerli kod) → S3 1.300, açık 01.03; o zaman göç 68 de bağsız parayı saymalı (2.5.2'den gelen dosyada aynı sayı için).
  - C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır) — iki yol ayrık kalır.
  Hangisi seçilirse seçilsin göç ile yerli AYNI tanımı kullanmalı (bugün aynı geçmiş iki farklı sayı veriyor).
- En küçük düzeltme önerisi: tek tanım — A seçilirse captureHeld'in kaydı kartın kendi tahsilatlarıyla kurulmuş havuzdan (held-replay ile aynı formül; kart tahsilatları + önceki kayıtlı iadeler), B seçilirse held-replay'e bağsız paranın kart payı eklenir.

## BULGU 3 — GERİLEME (c030'a göre) / KARARA AYKIRI OLABİLİR, ORTA: kapsayan Mevcut Borç kartında kilit varken yazılan iade hiçbir taksiti kapatmıyor (ya da en sonuncuyu) → Gecikmiş Borç kilidin varlığına göre değişiyor (kilitli 600 = bütün bakiye, kilit kalkınca 300); ilk vade 15.01 ise KS41-2 = B'nin örnek sayısıyla (15.03 gecikmiş 300) çelişir
- Dosya: `server/routes/invoices.mjs` (kilitli iadede kart küçülmez — lockMark / keep) + tek borç sırası (`server/lib/obligation-queue.mjs`) — iade alacağının kartın hangi taksitine düştüğü.
- Betik: `docs/kanit/2026-12-21/dk-p1/kapsayan.mjs` (env OKU_ZAMAN, ILK_VADE); çıktılar `kapsayan-{c030,taban,v252,p1e}-UTC.json` (okuma 15.03), `kapsayan-{c030,p1e}-2002-Istanbul.json` (okuma 20.02, İstanbul), `kapsayan-{c030,p1e,v251}-v1502-UTC.json` (ilk vade 15.02).
- Veri: F 01.12.2026 900 (3 × 300), kapsayan kart (coversBalance) 3 taksit ilk vade 15.01.2027, kilit 31.12, 10.01 iade 1 × 300, 20.01 karttan 700, sonra kilit kaldır / 31.12 / 30.11 / 31.12 / 31.01.
  | okuma | v2.5.2 | c030 | taban | **p1e** |
  |---|---|---|---|---|
  | 15.03 kilitli: kart Toplam / Kalan | 600 / 600 | 600 / 600 | 900 / 600 | 900 / 600 (KS41-2 = B ✓) |
  | 15.03 karttan 700 | 409 | 409 | 409 'görünen Kalan 600' | 409 'görünen Kalan 600' ✓ |
  | 15.03 kilitli: Gecikmiş Borç (overdueDebt) / eski anlam | 300 / 300 | 300 / 300 | 600 / 600 | **600 / 600** (bakiye 600; 15.03 taksiti vadesi gelmemiş) |
  | 20.02 kilitli (İstanbul) Gecikmiş Borç | — | 300 | — | **600** |
  | kilit kaldırılınca Gecikmiş Borç | 300 | 300 | 300 | 300 |
  | kilit 31.12 / 31.01 yeniden | 300 | 300 | 600 | **600** |
  | ilk vade 15.02, okuma 15.03, kilitli | — | 0 (v2.5.1 de 0) | — | **300** |
  Bakiye her yolda 600.
- Karar metni: KS41-2 = B AYNEN "(kart 900 / Kalan 600; sınır görünen Kalan → 700 'Kalanı Aşan Tutar' reddi; bakiye 600, 15.03 gecikmiş 300)"; S-P1C-1 = B "sonuç kilidin geçmişine bağlı olmaz". Karar metninde örneğin taksit tarihleri YOK: ilk vade 15.01 ise karar 300 / p1e 600 (KARARA AYKIRI); ilk vade 15.02 ise karar 300 = p1e 300 (c030 ve v2.5.1 0). Bu yüzden sınıf kesin değil → DOĞRULANMADI + soru.
- Gözlenen etki: aynı para (bakiye 600) için Gecikmiş Borç, Geciken Taksitler ve WhatsApp 'Vadesi geçen' yalnız kilidin durup durmamasıyla 600 ↔ 300 arasında değişiyor; kart penceresi üç taksiti 300 / 0 gösteriyor (Kalan 600 iken hangi taksitin kapandığı görünmüyor).
- KULLANICIYA SORULMALI (ders 43 — kapama sırası): kilit varken yazılan iade kapsayan kartta hangi taksiti kapatır?
  - A (ÖNERİ): en eski açık taksiti (kilit kalkınca bugün de böyle; S-KS35-2 = A 'iade … açık kısmı en eski taksitten kapatır' ile ve S-P1C-1 = B'nin 'kilidin geçmişine bağlı olmaz' ilkesiyle uyumlu) → ilk vade 15.01 örneğinde 15.03 gecikmiş 300, kilitli / kilitsiz aynı.
  - B: en yeni taksiti (p1e'nin kilitli hâli) → 15.03 gecikmiş 600 kilitliyken; kilit kalkınca 300.
  - C: Uç durum böyle kalsın (BİLİNEN SINIR olarak yazılır).
  Kâhinin KS41-2 hücresinin taksit tarihleri ana oturumca okunup (benim okuma iznim yok) hangi tarihle '300' dediği karşılaştırılmalı.

## BULGU 4 — ÖNCEDEN VAR, ama P1b'nin kapattığı yolun yanında açık kalan yol; ORTA (uç) — KULLANICIYA SORULMALI: kapalı (Kartı Kapat) kartta VAR OLAN tahsilat büyütülebiliyor
- Dosya: `server/routes/plans.mjs` — kapalı kart denetimi `op !== "update"` ile düzenlemeyi bilerek dışarıda bırakıyor.
- Betik: `docs/kanit/2026-12-21/dk-p1/kapali.mjs`; çıktı `kapali-{c030,p1e}-UTC.json`.
  | işlem (kart kapalı) | c030 | p1e |
  |---|---|---|
  | yeni tahsilat | 200 | 409 plan-closed (ileti Türkçe ve açık: "kapalı karta tahsilat girilmez … Yeniden Aç ile açın") — KS41-5 = A ✓ |
  | var olan 300 → 500 büyütme | 200 (DB 500) | **200 (DB 500)** |
  | 100 → 50 küçültme / silme | 200 / 200 | 200 / 200 |
  | silinen tahsilatı Silinenler'den geri yükleme | 200 (satır 1) | 409 plan-closed (satır 0) |
- Karar metni: KS41-5 = A AYNEN "kapalı karta Taksit Tahsilatı girilemez; düzenlenmiş kartta sınır düzenlenmiş tutar". Büyütme kapalı karta +200 tahsilat yazmakla aynı para etkisi; karar büyütmeyi anmıyor.
- KULLANICIYA SORULMALI: A (ÖNERİ) kapalı kartta var olan tahsilat BÜYÜTÜLEMEZ (küçültme / silme serbest — para geri çıkar) / B düzenleme serbest kalır / C Uç durum böyle kalsın (BİLİNEN SINIR). Ayrıca 'Taksite Aktar' (adoptPayment) yolunda kapalı kart denetimi aranmadı — DENENMEYEN.

## KARARLA AÇIKLANAN farklar (c030 ↔ p1e)
- KS41-1 = B: kilitli tam iade (F 900, D 200, 300 tahsil) iade belgesinde açık c030 100 / 300 → p1e 0 (avans). A1 ve A2 hücreleri (`karsilastir-UTC.txt`). Kilitsiz (A0) iade açığı p1e = c030 (tabanda 0'dı — taban gerilemesi p1e'de kapanmış).
- KS41-2 = B: kart 900 / Kalan 600, 700 reddi görünen Kalan ile (BULGU 3 tablosu, ilk iki satır).
- KS41-3 = A: kilitsiz, kart tahsilatlı hücrelerde kart Toplam 300 / Ödenen 300 / Kalan 0 (c030 0).
- KS42-4 = A ve S-P1C-1 = B: kilit kaldır → 600, 30.11 → 600, 31.12 yeniden → 900, 31.01 ileri → 900 (`kapsayan-p1e-UTC.json` adım 3–7; d71 k1 900 / k2 600 / k3 900 ile aynı).
- KS41-5 = A: kapalı karta yeni tahsilat ve geri yükleme reddi (BULGU 4 tablosu).
- Uç not (DÜŞÜK, KULLANICIYA SORULABİLİR): kilitsiz, D yok, yalnız kart SEÇİLMEDEN 300, tam iade → iade belgesinin açığı c030 0 → p1e 300 (`karsilastir-UTC.txt` A0-kilitsiz|yok|bagsiz300|tam). KS41-3 tabanı bağsız parayı kartta tuttuğu için iade 300'ü faturanın açığını aşıyor sayılıyor; bakiye −300 iki kodda aynı. Karar 'para sayıları her okumada aynı' der — iade açığı okumada değişmiyor; soru yalnız açığın 0 mı 300 mü olacağı: A (ÖNERİ) 300 kalsın (para kartın taksitinde; iade fazlası) / B 0 / C Uç durum böyle kalsın.

## ÖNCEDEN VAR (kapsam dışı; ana oturuma bilgi)
- Kilitli + bağsız hücrelerde carinin 'eski anlam' gecikmişi 300 c030'da da var (BULGU 1 ile aynı sınıf).
- `goc-fark-UTC.txt` S4: kart Kalan 0 iken 15.03'te 'eski anlam' gecikmiş 300 — c030 / göç / yerli aynı, v2.5.1'de 0 → 2.5.2'den beri; WhatsApp 'Vadesi geçen' metnine gider.

## NE ARA
- (a) DENENDİ — `hucre.mjs` (4 kilit zaman çizgisi × D {yok, eski, yeni} × ödeme {kart, bağsız} × iade {tam, kısmi} × sonrası {yok, iptal, ikinci, kapat}; c030 / taban / p1e; iki saat dilimi aynı) → `karsilastir.py` (66 farklı satır, her biri sınıflandı: KS41-1 / KS41-3 açıklanan + BULGU 1 + uç not).
- (b) DENENDİ — `goc.mjs` + `goc-karsilastir.py` (v2.5.1 / göç 68 / yerli / c030; S1–S6; ilk ve ikinci açılış, kilit kalk / kon) → BULGU 2.
- (c) DENENDİ — `gecikmis.mjs` (cari kartı, Cari Listesi, kart penceresi, yaşlandırma, geciken taksitler, WhatsApp hedefleri) → BULGU 1; `kapsayan.mjs` → BULGU 3.
- (d) KISMEN — `kapali.mjs` (kapalı kartta yeni / büyüt / küçült / sil / geri yükle) → BULGU 4; adoptPayment ve yedekten geri yükleme denenmedi.
- (e) KISMEN — `motor-kos.mjs` (p1e tohum 1–8 × 500 işlem + tohum 9 × 250: 0 uyuşmazlık; mutant M1 'kart kilitsiz iadede hiç küçülmez' 9 tohumun 4'ünde yakalandı (1, 2, 4, 7), M2 'bağsız pay düşülmez' 0 — M2 hücre matrisinde p1e'den farksız, eşdeğer olabilir); komşu okuyucular kodda tarandı (whatsapp.mjs, whatsapp/queue.mjs overdueOf, accounts.mjs waFacts).

## BAŞ MİMAR YORUMLARININ DEĞERLENDİRMESİ
1. Motor gevşemesi — kabul edilebilir ama zayıf: keptByMoney programın kendi accountPaid sayısına dayanıyor (öz-referanslı, ders 5 — accountPaid yanlışsa gevşeme onu örter); KS41-3'ün 'küçültme kartın açığını aşarsa' koşulu denetlenmiyor, her kilitsiz iadeli kartta uygulanıyor (karardan geniş). M1 yalnız 4/9 tohumda yakalandı. Program değişmez → SONRAKİ SÜRÜME (test modeli).
2. İade belgesinin açığı (lockMark) — KS41-1 = B ile uyumlu (A1 / A2 0); kilitsiz yolda c030 ile aynı. Uç not yukarıda.
3. Kapalı kart — yeni tahsilat ve geri yükleme reddi doğru, ileti açık Türkçe; büyütme yolu açık (BULGU 4).
4. Kapı sorgusu (keptPlanIds) — kod okundu; kapsamlı ve kapsamsız çağrı aynı sonucu verecek biçimde; plan carisi = fatura carisi varsayımına dayanıyor. Büyük veride sorgu planı / süre ölçülmedi — DENENMEYEN (ders 47 / 53 ana oturumun hız kabul ölçümünde).
5. Göç 68 — v2.5.1 ve c030 ile aynı sonucu veriyor (S1–S6); ama 2.5.3'ün kendi yazdığı kayıtla aynı tanımı kullanmıyor (BULGU 2). Okunamaz sınıf üretilemedi (Mutabakat Günlüğü bütün koşularda boş) — göç cümlesi okunmadı.
6. Kapsayan Mevcut Borç kartı — Toplam / Kalan / 700 reddi / S-P1C-1 = B doğru; Gecikmiş Borç kilide bağlı (BULGU 3).
7. Devirli = devirsiz — DENENMEDİ (devirli dosya kurulmadı; süre).
8. WhatsApp — paymentLinesOf yalnız tutarı 0 devir açılış satırını atıyor, doğru; KİME KAÇ KEZ ilkesi doğrudan etkilenmiyor; ama 'Vadesi geçen' / 'Sıradaki taksit' alanları BULGU 1 (ve BULGU 3) yüzünden yanlış sayı taşıyabilir; Ödeme Hatırlatma elemesi (overdueOf) aynı alanı okur.

## DOĞRULANMADI
- Ödeme Hatırlatma otomatik gönderiminin BULGU 1 hücresinde hatırlatma üretip üretmediği (bağlantı kurulmadan önizleme koşulmadı; aynı alanı okuduğu koddan görüldü).
- BULGU 3'ün karara aykırılığı (karar örneğinin taksit tarihleri girdide yok).

## DENENMEYEN
- Yorum 7 (devirli = devirsiz), yedekten geri yükleme sonrası kesim kaydı, adoptPayment / Taksite Aktar'da kapalı kart, okunamaz göç cümlesi, 2.5.1 verisinden doğrudan göç (2.5.1 → p1e), keptPlanIds sorgu planı / büyük veri süresi, ekran (yalnız API).
- Tam npm test, kâhin, uzun mutabakat, e2e — görev gereği koşulmadı.

## SONRAKİ SÜRÜME
- Motor gevşemesinin (keptByMoney) bağımsız bir kart sayısına bağlanması ve KS41-3 koşulunun motorda daraltılması; M1'in kaçtığı tohumlar (3, 5, 6, 8, 9).
- M2'nin eşdeğer mi eksik test mi olduğu.

## OKUNAN DOSYALAR
CLAUDE.md; docs/BAGIMSIZ-DOGRULAMA-PRENSIBI.md; docs/devir/2.5.3-DEVAM/dk-p1-istem.txt ve dk-p1-girdi.md; fark c030d1351..t253-p1e (server/app.mjs, server/lib/held-replay.mjs, server/lib/migrations.mjs, server/lib/obligation-input.mjs, server/lib/obligation-queue.mjs, server/routes/accounts.mjs, invoices.mjs, plans.mjs, whatsapp.mjs, test/mutabakat/motor.mjs); test/p1b-iade-taksit-253.test.mjs, test/p1-goc68-253.test.mjs (baş), test/p1c-kapsayan-kart-253.test.mjs (baş), test/guvenilirlik/surumler.mjs, test/banka-210-gg2-hiz.test.mjs (baş), banka-210 ortak / hesap-ortak yardımcıları, mutabakat çekirdek testi (baş); server/lib/whatsapp/queue.mjs (overdueOf), server/routes/trash.mjs, server/routes/cheques.mjs (kısım). Okunmayanlar: docs/devir/2.5.3-DEVAM'ın öbür dosyaları, iş listeleri / KAYIT, test/bagimsiz, başka kanıt klasörleri, başka yedek dallar / worktree'ler.

## ORTAM / TEMİZLİK
- Eski kopyalar (git worktree) /root/destek-ortam/dk-p1/{t, e, v252, v251}, mutant kopyalar /root/destek-ortam/dk-p1/{m1, m2} — ana oturum gerekirse tam yolla siler.
- Yedek dalın son commit'i: aşağıda (ls-remote).
