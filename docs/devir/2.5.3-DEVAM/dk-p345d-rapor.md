# DAR KONTROL P345d — RAPOR (TASLAK; süren)

SÜREN KOŞU: yok (taslak ilk bulgudan sonra yazıldı; kalan maddeler sürüyor).

Fark: `git diff t253-p345c..t253-p345d -- . ':!docs' ':!test/bagimsiz'` (t253-p345d = 18d883ebd, taban t253-p345c = d9d8a93c7). Eski kod ayrı kopyada: /root/destek-ortam/dk-p345d/eski (git worktree, t253-p345c).
Betikler ve ham çıktılar: docs/kanit/2026-12-17/dk-p345d/ (kos.sh: yeni + eski × TZ=UTC + Europe/Istanbul; ozet.py; kart-karsi.py).

## Kabul (dört bulgu) — önceki dar kontrolün verisi
- senaryo-1 (R1–RA) ve senaryo-5 (X1–X3), yeni kod, iki TZ: kartlar (Ödenen / Kalan / taksit satırları), Alacak Yaşlandırma dilimleri, Gecikmiş, bakiye, Mizan 120 / 128 / 100, Geciken Taksitler devirli = devirsiz. Kalan farklar yalnız kalemin ADI / KAYNAĞI (fatura kalemi 'account' — önceden var, yorum 5). Çıktı: s1-ozet.txt, s5-ozet.txt, kart-karsi.txt.

## BULGU YÜKSEK-1 (GERİLEME) — konu 2, madde (a): "Hangi Taksite" bağlı tahsilattan sonra Taksit İadesi — Alacak Yaşlandırma'da hayalet 'Faturasız Alacak', Toplam Gecikmiş fazla, Nakit Akış'ta fazladan satır, kartta Ödenen / Kalan tutarsız

- Dosya:satır: server/lib/obligation-queue.mjs:1131 (bağlı tahsilatın parçaya giden payı `p.viaParts = toParts(...)` — iade düşülmeden) + :1144-1156 (P345d'nin yeni havuz netlemesi `pool` YALNIZ bağsız payı sınırlıyor; bağlı yolun viaParts'ı iade / ters kayıtla geri alınmıyor) + :1159-1176 (havuz eksiye düşünce yalnız `targeted` geri alınıyor, `viaParts` değil). Görünüm: :1723-1748 (assemble parça ekleme) ve server/lib/receivable-aging.mjs:113-124 (parça kuyruk kalanı).
- Betik: docs/kanit/2026-12-17/dk-p345d/senaryo-6.mjs, cariler Y1 ve Y9; çıktılar s6-yeni-utc/ist.json, s6-eski-utc/ist.json, özet s6-ozet.txt, kart-karsi.txt. İki TZ aynı.
- Veri Y1: kart 2.000 (Kayıt 01.10.2026; 20.11.2026 ve 20.01.2027, 1.000'er); şüpheli 1.000 (10.12.2026 — 1. taksitin payı, parça `:1t.<taksit>`). K'den sonra 1. taksite BAĞLI 400 (03.01.2027), sonra kartta Taksit İadesi 400 (04.01.2027). Rapor günü 05.01.2027. Bütün adımlar 200.
  - Devirsiz (yeni = eski): Alacak Yaşlandırma VG 1.000 · 31–60 1.000 · Faturasız 0 · Şüpheli 600 · Toplam 2.000; Gecikmiş 400; Nakit Akış "1. taksit (kalan) 400" + "2. taksit 1.000"; kart Ödenen 0 / Kalan 2.000.
  - Devirli ESKİ (t253-p345c): dilimler, Gecikmiş, Nakit Akış devirsizle AYNI (kart 600 / 1.400 — önceki bulgu sınıfı).
  - Devirli YENİ (t253-p345d): VG 600 · 1–30 400 · 31–60 1.000 · Faturasız Alacak 400 · Şüpheli 600; Gecikmiş 400; Nakit Akış "Faturasız Cari Alacağı 400 (20.11.2026)" + "1. taksit (kalan) 400" + "2. taksit (kalan) 600"; kart Ödenen 400 / Kalan 1.600, 1. taksit satırı "Tutar 1.000 · Ödenen 400 · Kalan 1.000" (toplamı tutmuyor).
- Veri Y9: kart 3.000 (01.09; 20.09 / 20.10 / 20.02.2027); şüpheli 2.000 (parçalar 1. ve 2. taksit). 2. taksite BAĞLI 500 (03.01.2027), sonra Taksit İadesi 500 (04.01.2027).
  - Devirsiz: VG 1.000 · 61–90 1.000 · 90+ 1.000 · Faturasız 0; Nakit Akış "2. taksit (kalan) 500" + "3. taksit 1.000"; kart 0 / 3.000.
  - Devirli ESKİ: VG 1.000 · 61–90 1.500 · 90+ 500 (dilim farkı — önceki bulgunun YÜKSEK-2 (b) sınıfı), Faturasız 0; Nakit Akış devirsizle AYNI.
  - Devirli YENİ: VG 500 · 1–30 500 · 61–90 1.000 · 90+ 1.000 · Faturasız 500; Nakit Akış "Faturasız Cari Alacağı 500" + "2. taksit (kalan) 500" + "3. taksit (kalan) 500"; kart 500 / 2.500, 2. taksit "Ödenen 500 · Kalan 1.000".
- Rapor geneli (9 cari): Toplam Gecikmiş devirsiz 7.700 · devirli ESKİ 7.700 · devirli YENİ 8.600; Faturasız Alacak devirsiz 200 · eski 0 · yeni 1.100. Bakiye, Mizan (120 9.400 / 128 6.100 / 100 55.000), cari kartı Gecikmiş ve Toplam üç durumda aynı.
- Kök neden: bağlı tahsilat önce taksitin parçasını kapatıyor (viaParts) — iade (ya da karşılıksız çekin ters kaydı) gelince havuz eksiye düşüyor; geri alma yalnız `targeted` payından yapılıyor, parçaya giden pay kapalı kalıyor. Bu fark açılışın payını (openingShare) bağlı tahsilattan düştüğü için iade artık kartın açılışından düşüyor: 1. taksitin açılışla kapanmış payı yeniden açılıyor, parça da 600 açık; kart görünümü aynı taksite iki kez yazıyor, Alacak Yaşlandırma kalemler toplamını bakiyeden küçük bulup farkı 'Faturasız Alacak' diye en eski hareket gününe yazıyor. P345d bağsız yolu (R1 / R2) havuz netlemesiyle düzeltti; bağlı yol aynı netlemeyi almadı. ESKİDE bu veride dilim ve Nakit Akış devirsizle aynıydı → GERİLEME bu farkla (openingShare + yaşlandırmanın kuyruk kalanı okuması) geldi.
- Kullanıcıya etkisi: Alacak Yaşlandırma'da olmayan 'Faturasız Alacak' ve 1–30 Gün; Toplam Gecikmiş fazla; Nakit Akış'ta fazladan "Faturasız Cari Alacağı" satırı ve eksik taksit kalanı; Taksit Kartları'nda iade sonrası Ödenen 400 (devirsizde 0) ve taksit satırı tutarsız. Bakiye / defter / Gecikmiş doğru.
- En küçük düzeltme önerisi: kartın havuzu eksiye düşünce (ya da parçaya giden bütçe hesaplanırken) BAĞLI yolun parçaya giden payı da netlensin — bağlı tahsilatın viaParts'ı iade / ters kayıtla, `targeted` gibi en yeniden geriye azaltılsın (lib/plans.mjs allocate kural 3 ile aynı ilke; devirsiz dosyada iade bağlı payı geri açar). Para çekirdeği → komşulara mutabakat ve güvenilirlik (ders 60). Kural sorusu DEĞİL: karar "devirli = devirsiz".
