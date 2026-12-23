# 2.5.4 dar kontrol — şüpheli tutarın dağıtımı (t254-son4a..t254-son4b)

**GERİLEME / KARARA AYKIRI bulgu VAR** (TASLAK — koşular sürüyor)

## ORTA-1 — 2.5.3 ile devredilmiş dosyada iki şüpheli kaydı olan müşterinin Gecikmiş'i BOZULUYOR (kararın kendi örneği)
- Aykırı: S-254-IKI-SUPHELI = A ("Gecikmiş 1.500 görünmeli"); iddia (4) "yayındaki sürümün doğru gösterdiği hiçbir sayı bozulmaz".
- Adımlar: 01.12 fatura 400 (vade 10.06.2027) · 02.12 400'ü şüpheli · 05.12 fatura 300 (vade 10.01.2027) · 10.12 150'si şüpheli · 05.01 yıl sonu devri **2.5.3'ün gerçek koduyla** · dosya yeni kodla açılır.
- Gecikmiş (28.01 ve 10.03): ikiz 150 · 2.5.3 150 · eski kod (son4a) 150 · **yeni kod 0**. Bakiye 700, şüpheli 550 aynı.
- İkinci örnek (H1): fatura 400 (vade 10.06) · 02.12 100 şüpheli · 05.12 Borç Yaz 50 (vade 01.04) · 10.12 50 şüpheli · 2.5.3 devri · 12.01 ikinci kayıt Şüpheliden Çıkar → ikiz 0 · 2.5.3 0 · eski 0 · **yeni 50**. Kartla da (H1b) aynı.
- Kök neden: server/lib/obligation-queue.mjs:1724 `(item.day ?? item.born)`. Devrin şüpheli satırının `born`'u bilerek şüpheli KAYDIN günüdür (server/lib/obligation-input.mjs:210-223); yeni kod onu `day` ile eziyor
  (2.5.3'ün `k` payında "" → en eski sayılır; `f` payında hareket günü). İlk kayıt öbür kaydın payını alıyor, ikinci kayıt şüphesiz faturayı tutuyor.
- Ocak'ta HİÇBİR işlem olmadan da: N1 (fatura 1.000 vade 10.05 · 300 şüpheli · fatura 200 vade 10.01 · 120 şüpheli) ikiz/2.5.3/eski 80, yeni 0; N2 (üçüncü faturayla) 160 → 80; N3 (ilk borç kart) 80 → 0.
- Devri Yenile'den sonra hepsi ikizle aynı.
- Öneri (deneniyor): yalnız payın `born`'una dönmek YETMİYOR (K31 yine 0). Müşteride önceki sürümün payı (`k`, eksiz, kartını yazmayan `t`) varsa şüpheli dağılımı eski kuralla (hep `born`) yapılsın; K10 yine BİLİNEN SINIR olur.
