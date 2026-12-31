# teklif-ekran dar kontrol (6b9488a6c, 31.12.2026): YÜKSEK yok · ORTA 6 · DÜŞÜK 3

İncelemecinin betikleri `betik/teklif-ekran/` (`AGAC=<program ağacı>` ile). Hepsini ana oturum kendi denemesiyle de üretti; yeni ekrandakiler 1af48b506'da düzeltildi (senaryo-teklif-258 adım 16–21).

| # | Sınıf | Bulgu | Nerede | Sonuç |
|---|---|---|---|---|
| 1 | ORTA | Ürün adı hızlı yazılıp Enter'a basılınca önceki harflerin listesindeki ilk ürün geliyor | teklif + 2.5.7 faturası | teklifte düzeltildi; fatura SORULACAK (iş listesi 7) |
| 2 | ORTA | Barkod + Enter'ın yanıtı miktar yazılırken gelirse rakamlar karışıyor (125 → 251 / 512) | teklif + 2.5.7 faturası | teklifte düzeltildi; fatura SORULACAK (7) |
| 3 | ORTA | 31.11.2026 gibi olmayan gün sessizce bugüne / Süresiz'e / boşa dönüyor | teklif | düzeltildi. Benzeri 2.5.7'de de var (fatura vadesi, + Borç) → SORULACAK (8) |
| 4 | ORTA | Kabulde cari yazılıp seçilmezse sessizce yeni cari açılıyor | teklif | düzeltildi |
| 5 | ORTA | Kabulde miktar boş kalınca kalem siparişten sessizce düşüyor | teklif | düzeltildi |
| 6 | ORTA | 1024 genişlikte KDV %10 "%1" gibi okunuyor | teklif | düzeltildi |
| 7 | DÜŞÜK | Carisi silinmiş teklif dokunmadan kaydedilince posta kodu, ülke ve cari bağı siliniyor | teklif | düzeltildi |
| 8 | DÜŞÜK | Süresi dolmuş teklif cari silmeyi engelliyor (plan kural 16'ya aykırı) | teklif | düzeltildi |
| 9 | DÜŞÜK | Dolu form açıkken Hızlı Arama'dan geçilince yazılanlar sorusuz siliniyor | teklif + 2.5.7 faturası | teklifte düzeltildi; fatura SORULACAK (9) |

İyi çıkanlar: dokunmadan kaydetme (posta kodlu elle alıcı dışında) · yavaş ağda çift tıklama ve kopma tek belge · ekran = PDF = Excel (TRY, USD, EUR; iskonto, dört KDV oranı) · iki kişi · yetkisiz kişi · 14 kalemli menü altı ekran boyunda.
Denenmeyen: lisansı bitmiş ofis, Haciz Uyarıları açık 15 kalemli menü, Devri Yenile'de teklif ekranı, Windows.
Ana oturumun ek denemesi (2.5.7 kodu): `betik/fatura257.mjs` (hızlı yazım, yavaş ağ, vade, Hızlı Arama), `betik/vade257.mjs` (boş giden vade ertesi gün Gecikmiş Borç).
