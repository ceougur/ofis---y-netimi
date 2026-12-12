# H1 — Banka 'Diğer İşlem' hesap kutusu (H-1) + F-7 ipucu — RAPOR TASLAĞI (ajan h1)

ANA YANIT HAZIR: 725eed802 (07:05 UTC) — düzeltme 3ac9059bc + senaryo 8afe4989f + kanıt 725eed802; yedek dalı claude/ajan-253-h1.

SÜREN KOŞU: h1-banka-210 (senaryo-banka-210, güncellenmiş 23b) — başlangıç 07:14 UTC, kanıt docs/kanit/2026-12-12/h1-banka-210.*. senaryo-banka-210-temel GEÇTİ 80/80 (h1-banka-210-temel).

## Değişen gözlenebilir davranış (önce → sonra)
- Banka → Hareketler → + Diğer İşlem, İşlem Türü Diğer Gelir → Diğer Gider (klavye ya da fare), Tutar 1.101 → Kaydet:
  ÖNCE defterde B 653 Komisyon Giderleri 1.101 (istek gövdesi gl=653) → SONRA B 659 Diğer Olağan Gider ve Zararlar 1.101 (gl=659).
- Diğer Gider → Diğer Gelir, 2.201: ÖNCE A 642 → SONRA A 649.
- Planlı İşlem formu Diğer Gelir → Diğer Gider → Planla → Gerçekleştir, 5.501: ÖNCE plan 653 kaydedildi, Gerçekleştir 653 yazdı → SONRA 659.
- İşlemi Düzelt (eski 653 Diğer Gider kaydı, 6.601 → 6.602): ÖNCE form 659 ile açılıyor, yeni kayıt 659 (kaydın hesabı SESSİZCE değişiyordu) → SONRA 653 açılır, 653 yazar.
  Eski 646 Diğer Gelir kaydı: ÖNCE 649 → SONRA 646.
- Banka Ayarları'nda Diğer Gider 770 iken Gelir → Gider, 7.701: ÖNCE 653 → SONRA 770 (ayardaki).
- Gider / Gelir Hesabı kutusu kapalı 'Gelişmiş Seçenekler'den formun ana alanlarına (Tutar'ın altına) taşındı; Diğer Gider'de altında ipucu
  "Kira, elektrik gibi genel giderlerde 770 seçin"; Diğer Gelir'de ipucu yok; Kart Borcu / Kredi / Masraf türlerinde kutu yok.

(Bölümler adım adım eklenir.)
