# DAR KONTROL dk-g1b — 2.5.3 G1b (t253-g1-aday 7a6a3044f .. t253-g1b-aday 816a18861) — TASLAK

SÜREN KOŞU: yok (taslak; bölümler ekleniyor)

## İLK BULGU (taslak)
- B-1 (yorum 4) GERİLEME / ORTA: kapsayan Mevcut Borç kartı (3 taksit) + kilitli iade 300 — '+ Tahsilat' formu 'Kalan ₺600,00 · sıradaki 1. taksit ₺300,00 (5 gün gecikti)'
  diyor; aynı pencerede 1. taksit 'iade / değersiz ₺300,00 · Ödendi', Geciken ₺0,00 · 0 taksit. t253-g1-aday: '(carinin avansıyla kapalı görünüyor)'.
  Kök neden: client/assets/hof-plans.js editEntry — nextState `covered > 0.005` koşuluna bağlı; collectLeft ile covered 0 olunca satırdaki kapanış açıklanmıyor.
  Betik: docs/kanit/2026-12-21/dk-g1b/c-ekran.mjs (AKAN=1 ILKVADE=2027-01-15), çıktı c-gec-{t,g1b}-ist.txt, görüntü g1b-kapsayan-geciken-form.png.
