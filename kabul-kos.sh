#!/bin/bash
# D2 kabulü: kabul-kos.sh <ağaç> <etiket> [betikler] — teker teker, ortak sırada
A=$1; E=$2; K=/root/destek-ortam/254-hazirlik/dalga2; cd $K/yenile || exit 1; : > ozet-$E.txt
for x in ${3:-kabul-yenile kabul-durak kabul-kilit}; do YER_BEKLE=5400 KOK=$A CIKTI=$x-$E.out SURE=1500 bash $K/kos.sh yenile $x.mjs > /dev/null 2>&1; echo "$(date -u +%H:%M) $x · $(tail -2 $x-$E.out | tr '\n' ' ' | cut -c1-200)" | tee -a ozet-$E.txt; done
