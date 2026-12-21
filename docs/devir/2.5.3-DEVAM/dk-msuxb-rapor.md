# DAR KONTROL dk-msuxb — TASLAK (21.12.2026)
SÜREN KOŞU: b* betikleri (bozma, 001, ret iletisi, ekran).
## BULGU 1 (yorum 1 + 3) — oturumda bekleyen dondurma: kilit ikinci kez değişince ara koşu BIRAKILIR, arşivin değerleme kartları kâhinden farklı; oturumda kilit konduktan sonraki kart fiyatı kilitli yılın Bilanço / Gelir Tablosu sayısını değiştirir
Betik docs/kanit/2026-12-21/dk-msuxb/a1-kilit-dizileri.mjs; çıktılar a1-*.txt (UTC + İstanbul; 790e876ff'te fark yok).
- ay-ay-ileri (kilit 31.10 → Kasım gideri → kilit 30.11 → 15.12 alışı 2 × 150 → kilit 31.12): arşivin 30.11 Bilançosu aktif 5.949,00 (kâhin, 790e876ff) ≠ 6.449,00 (aday2).
- geri-ileri + kart fiyatı 150: oturumda 31.12 Bilanço aktif 7.464,00 ≠ 7.964,00, Gelir Tablosu dönem kârı 2.464,00 ≠ 2.964,00; Bitir'den sonra arşiv kâhinle aynı.
