#!/bin/bash
# KB-2c tam mutasyon: süre sınırına takılan parçalar tek tek (ders 55: her parça kendi sınırıyla, ~47 dk x 1,5)
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1d-kb2c
C2=/root/destek-ortam/ana-yk/kb2c
MM=test/bagimsiz/muhasebe
r=$1
yaz(){ echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
yaz "BAŞLA kalan $r yük $(cut -d' ' -f1-3 /proc/loadavg)"
( cd $C2 && MUTASYON_ARALIK=$r TZ=Europe/Istanbul KANIT_DIR="$O/kanit" timeout 4300 node tools/kanit.mjs kos kb2c-yk-tam-ist-${r/:/-} -- python3 -I -B $MM/mutasyon.py ) > $O/kb2c-yk-tam-ist-${r/:/-}.out 2>&1
yaz "kb2c-yk-tam-ist-$r çıkış $? · $(grep -m1 '\[kanit\]' $O/kb2c-yk-tam-ist-${r/:/-}.out | cut -c1-200)"
