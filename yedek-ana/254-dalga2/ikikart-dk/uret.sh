#!/bin/bash
# uret.sh <etiket> [yeni ağaç] — dk-ikikart'ın iki küçük betiği (R5, R1): devirsiz + eski devirli (birlesik-254) + yeni devirli; hepsi aynı anda
E=$1; Y=${2:-/root/destek-ortam/ana-yk/d1t2-254}; ESKI=/root/destek-ortam/ana-yk/birlesik-254
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk || exit 1; mkdir -p cikti
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 NODE_PATH=/home/user/ofis---y-netimi/node_modules TZ=Europe/Istanbul
i=0; for x in "siz $Y devirsiz" "eski $ESKI devirli" "yeni $Y devirli"; do for b in r5 kucuk; do set -- $x; i=$((i+1)); T=$PWD/tmp-$E-$i; mkdir -p $T; ( TMPDIR=$T KOD=$2 ONCELIK=3 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 280 node $b.mjs $3 > cikti/$E-$b-$1.txt 2>&1; echo "çıkış $?" >> cikti/$E-$b-$1.txt; rm -rf "$T" ) & done; done; wait
for b in r5 kucuk; do for a in siz eski yeni; do echo "## $b $a"; grep -v "^PDF" cikti/$E-$b-$a.txt | cut -c1-260; done; done
