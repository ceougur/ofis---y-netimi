# 2.5.2 SON ADAY — TEK DAR KONTROL (dk-son) — TASLAK

Kapsam: `git diff t252-s7-d..t252-b2 -- . ':!docs'` (t252-b2 = 04fa11d18). Ağaç: ajanın kendi worktree'si (reset --hard t252-b2).
Başlangıç: 10.12.2026 ~23:55 UTC. Ortam: Yük 1,4 / 4 çekirdek, bellek kullanılabilir 14 GB, disk boş 16 GB.

SÜREN KOŞU: (j) eski kod t252-s7-d'de 5 yeni + 3 değişen test — başlangıç 11.12 ~00:12 UTC, çıktı /root/destek-ortam/dk-son/j/*.tap + ozet.txt (betik docs/kanit/2026-12-10/dk-son/j-eski.sh)

## Bölümler

### (b) + (c) — arşivdeki faturaya iade (K × D) ve taslak → Kes iadesinin işareti — DENENDİ, BULGU YOK
Betik `docs/kanit/2026-12-10/dk-son/c-arsiv-iade.mjs`; çıktı `c-arsiv-iade-b2-UTC.json`, `c-arsiv-iade-b2-Europe-Istanbul.json` (iki TZ aynı).
Veri (ayırt edici): F1 01.11 1.200 açık vade 30.11; F2 10.12 1.200 açık vade 31.03.2027; Kasım + Aralık KDV mahsubu; 05.01.2027'de F2'ye 600 iade.
Dört yol: devirsiz + Dönem Kilidi 31.12 (doğrudan Kes), devirsiz + kilit (Taslak → Kes), devirli (devrin kilidi), devirli (kullanıcı kilidi 31.12 devirden önce + devir).
Dördünde AYNI: Açık Faturalar F1 1.200 (31–60 Gün) / F2 Kalan 600 (Vadesi Gelmemiş); Açık Alacak 1.800; kart bakiye 1.800 / gecikmiş 1.200; Genel Bakış 1.800 / 1.200;
Alacak Yaşlandırma 600 + 1.200 = 1.800; Mutabakat kırmızısı yok. İşaret: devirsiz iki yolda lockAwareReturn = true (Taslak → Kes de işaretli); devirli arşiv iadesinde null (işaretsiz — K'nin yeni satırıyla kural dışı;
devirli dosyada K'deki kalan zaten devir kalemine gömülü olduğundan sayı aynı çıktı).
