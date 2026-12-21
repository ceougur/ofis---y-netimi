# DAR KONTROL P1 — rapor taslağı (iade – taksit kartı ailesi; fark c030d1351..t253-p1e = d5a3d8524)

SÜREN KOŞU: (yok — taslak bölüm bölüm yazılıyor)

## SONUÇ (taslak — bitince güncellenir)
KARARA AYKIRI ya da GERİLEME bulgusu VAR (en az bir YÜKSEK — aşağıda BULGU 1).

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
