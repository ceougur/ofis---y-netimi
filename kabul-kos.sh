#!/bin/bash
# IK kabulü: kabul-kos.sh <ağaç> <etiket> — 72 hücre + eski sürümün devri + ikinci devir (teker teker, ortak sırada)
A=$1; E=$2; K=/root/destek-ortam/254-hazirlik/dalga2; cd $K/ikikart || exit 1; : > ozet-$E.txt
for x in "kabul-ikikart 900" "kabul-eski-devir 600" "kabul-ikinci-devir 600"; do set -- $x; ESKI=/root/destek-ortam/ana-yk/son3 YER_BEKLE=5400 KOK=$A CIKTI=$1-$E.out SURE=$2 bash $K/kos.sh ikikart $1.mjs > /dev/null 2>&1; echo "$(date -u +%H:%M) $1 · $(tail -2 $1-$E.out | tr '\n' ' ' | cut -c1-200)" | tee -a ozet-$E.txt; done
