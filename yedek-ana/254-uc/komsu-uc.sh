#!/bin/bash
# komsu-uc.sh <ağaç> <etiket> <TZ> — üç küçük düzeltmenin komşu testleri (komsu-uc.txt) üç parça; özet r-ik3/<etiket>.txt
A=$1; E=$2; export TZ=$3 SURE=5400 ES=2 ONCELIK=${ONCELIK:-5} YER_BEKLE=7000
D=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2; mkdir -p $D/r-ik3; O=$D/r-ik3/$E.txt; echo "$(date -u +%H:%M:%S) BAŞLADI $A TZ $TZ yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O
split -n r/3 -d $D/komsu-uc.txt $D/r-ik3/$E-l
for i in 00 01 02; do bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh $A $E-$i $(cat $D/r-ik3/$E-l$i) >> $O 2>&1 & done; wait
echo "$(date -u +%H:%M:%S) BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O; cat $O | cut -c1-260 | head -40
