# DAR KONTROL H1b — rapor (taslak)

Fark: `git diff t253-d3e..t253-h1b -- . ':!docs'` (cd71d84aa). Not defteri /root/destek-ortam/dk-h1b/. Kanıt docs/kanit/2026-12-12/dk-h1b/.

SÜREN KOŞU: dar-h1b.mjs yeni kodda (BOLUM=A,B,U,D,G,I,V) — başlangıç 11:0x UTC — çıktı docs/kanit/2026-12-12/dk-h1b/yeni-h1b.txt

## Ara sonuç
- (g) Yeni senaryo (senaryo-banka-h1-253) eski kodda (t253-d3e, ayrı worktree; eski kopyaya yalnız yeni senaryo dosyası): 63 geçti, 19 kaldı;
  kalanların hepsi BEKLENEN nedenle (Ia/Ie/Ib/Id/Ic önbellekteki eski varsayılan 649/659 ya da 642/770; F/Id/If 'satır yok').
  Çıktı: docs/kanit/2026-12-12/dk-h1b/eski-t253-d3e-senaryo-banka-h1-253.txt
