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
