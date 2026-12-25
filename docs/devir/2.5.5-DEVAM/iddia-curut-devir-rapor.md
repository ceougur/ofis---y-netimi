# 2.5.5 — Çürütme: devir gözünün dört bulgusu (ara kayıt)

Program 8499a3f30; kendi betiğim, programın kendi API'si (kos1.mjs). İlk tur 2.5.5'te bitti (çıkış 0).

| # | Bulgu | Ara hüküm | Görülen |
|---|---|---|---|
| 1 | Davalık + iadeli fatura + fazla Ocak tahsilatı, Sadece Bakiyeyi Aktar | üretildi | devir durdu: 120 beklenen 0 / alacak 200; 128 beklenen 300 / 500. Öbür seçenek, Kasım tarihi ve 600 + 200 bölme durmuyor |
| 2 | Borç sırası Sadece Bakiyeyi Aktar'da korunmuyor | üretildi | Gecikmiş 150 (devredilmemiş 350); taksitler 0 / 150 / 200 (200 / 150 / 0) |
| 3 | İptal edilen Ocak iadesi, Mahsup Et | üretildi | kart Kalan 400, Gecikmiş 0 (ikiz 600 / 200); mahsup adresi 404; Devri Yenile sonrası 600 / 200 |
| 4 | Fiyatsız ürün | üretildi | 130 (belge 160) ve 100 (belge 180); faturasız girişte 160 |

SÜREN KOŞU: v2.5.4 karşılaştırması ve az şartlı komşular.
