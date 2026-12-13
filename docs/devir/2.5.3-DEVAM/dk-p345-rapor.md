# DAR KONTROL P4a + P3b + P5 — RAPOR TASLAĞI (t253-p2-brl..t253-p345, d1e6a4dd3)

SÜREN KOŞU: yok (taslak; bölümler eklendikçe güncellenir).

## BULGU 1 — YÜKSEK (P4a, NE ARA b) — taksit kartındaki şüpheli payı kalemlere bölünmüyor; parça kartın KAYIT gününü alıyor (devirli ≠ devirsiz)
- Betik: docs/kanit/2026-12-13/dk-p345/s2-p4a-taksit.mjs; çıktılar s2-yeni-UTC.txt, s2-yeni-Europe-Istanbul.txt, s2-eski-*.txt.
- Veri (programın API'si): cari "Taksitli Şüpheli", taksit kartı 3.000 (kayıt 01.09.2026; taksitler 20.09 / 20.10 / 20.11, 1.000'er), Şüpheli Alacağa Al 2.000 (10.12.2026), K 31.12.2026, rapor 05.01.2027.
- Devirsiz Alacak Yaşlandırma: 90+ 1.000 · 61–90 1.000 · 31–60 1.000 (Vade Gecikme 107). Devirli (yeni kod): 90+ 2.000 · 61–90 0 · 31–60 1.000 (Vade Gecikme 126). İki TZ aynı.
  Veri tabanı (devirli): tek parça `:1k` 2.000, due_date 2026-09-01 (kartın kayıt günü; iki taksitin vadesi 20.09 / 20.10 olmalıydı). Toplam, bakiye, gecikmiş, Mizan 120 / 128 devirli = devirsiz.
- Kök neden: server/lib/devir/plan.mjs doubtfulShares (≈ satır 243–251): `gun = item.invoiceId || invoiceItem || piece ? item.vade || item.date : item.date` — taksit kartı kalemi (item.planId) `item.date` (kartın kayıt günü) alıyor; borç sırasının kart parçaları `vade: row.dueDate, date: card.date` taşıyor (server/lib/obligation-queue.mjs 220). Aynı günlü iki pay `push` içinde birleşiyor → tek parça.
- Eski kod (t253-p2-brl): dilimler AYNI yanlış (90+ 2.000), ayrıca 'Faturasız' 2.000 → GERİLEME DEĞİL; karar (S-BRLD-2 = A: devirli = devirsiz; görev 'k: kalem payı (fatura / taksit kartı …)') taksit kartında EKSİK uygulanmış.
- En küçük düzeltme: doubtfulShares'te gün koşuluna `item.planId` eklenir (taksit payı `item.vade`). Kalıcı teste taksit kartı + şüpheli satırı (bu veriyle ayırt edici: kayıt günü 126 gün 90+, vadeler 107 / 77 gün).
