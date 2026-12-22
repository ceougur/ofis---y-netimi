#!/bin/bash
# dk-d1 bulgularının DÜZELTİLMEMİŞ kodda yeniden üretimi (b = D1 kodu, e = D1 öncesi, v = 2.5.3, t = devirsiz kilitsiz ikiz) + 2.5.3 ile devredilmiş dosyanın yenilenmesi
D=/root/destek-ortam/254-hazirlik/d1t2; H="N1 N2 N4 Q1 P3 P2"
for p in b t v e; do bash $D/dene.sh u1 $p $H; done
echo "=== OKUMA u1"; python3 -I $D/oku.py u1 bevt $H
SURUM=v2.5.3 YENILE=1 bash $D/dene.sh u1y b N1 N4 P3
for a in N1 N4 P3; do cp $D/cikti/u1-$a-t.json $D/cikti/u1y-$a-t.json; done
echo "=== OKUMA u1y (2.5.3 ile devredilmiş, D1 koduyla yenilenmiş)"; python3 -I $D/oku.py u1y b N1 N4 P3
echo "BİTTİ $(date -u +%H:%M:%S)"
