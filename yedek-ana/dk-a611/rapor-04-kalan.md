## DOĞRULANMADI
- WhatsApp 'son ödeme' (DÜŞÜK-1) sayıyla ölçülmedi.
- BM-CI-3: ürünün 'odak çubuktayken yeniden çizim yok' davranışı zorlanmadı; yardımcının ürün davranışını gizlemediği kod okumasıyla (tarih yazıldıktan sonra durum ayrıca okunuyor).
- 'Tümünü Sıfırla'da stock_price_history satır sayısı okunmadı (ürünler silinir; geçmiş tablo yalnız devirde okunur — etkisi düşük beklenir).
- Göçlerin yarıda kesilme / dolu disk / kilitli dosya arızası koşulmadı; kod okuması: dördü de IF NOT EXISTS / addColumn ile eşgüçlü, store.raw içinde.

## DENENMEYEN
- Ekran (e2e) koşusu yok: İş R geri alımı yalnız bayt karşılaştırmasıyla (hof-report-center.js = 1be55d8c7); senaryo-bkt1 / bkt2 koşulmadı.
- Devirli raporların (c) tam taraması yapılmadı — yalnız p1 senaryosunun mizan / KDV Özeti / yevmiye / Mutabakat'ı; yeni testlerin yalnız biri (sur7) eski kodda koşuldu, d4a10-cari-mizani eski kopyada yardımcı eksikliğinden düştü (neden geçersiz, yeniden koşulmadı).
- Hız ölçümü yok (bu görev hata arıyor; ölçüm kilidi başka ajandaydı).
- 31 ölçülmüş yol dışı eşdeğerlik yalnız d4a6-v251 fikstüründe (tek veri seti, ~25 cari); büyük veri (temiz-100k) eski ↔ yeni karşılaştırması yapılmadı.
- Uzaklık 2 komşu taraması yalnız Excel açılış satırı (accountLedger) okuyucuları ve yeni tabloların okuyucuları için (git grep); bütün diff için değil.

## SONRAKİ SÜRÜME
- DÜŞÜK-1 (WhatsApp son ödeme günü).
- 'pos-bekleyen' iletisinin 'destek ekibine başvurun' çıkmazı — zaten S-D4A11-2 = A ile TUR 12'de.
- Mutabakat Testi'nin pinnedOld kartta Cari Mizanı ↔ 120 ve sıfırlama sonrası artık açılış tablosunu yakalamaması (ORTA-1 / ORTA-2'nin düzeltmesiyle birlikte ele alınabilir).
