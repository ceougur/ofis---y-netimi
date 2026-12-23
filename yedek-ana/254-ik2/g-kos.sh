#!/bin/bash
# g-kos.sh <tohum:adet> [sürümler] — g.mjs'i ikiz + dört sürümde koşar (deneme = 71c647f21 kopyası); çıktı cikti/g<tohum>-<ad>.json
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul} YER_BEKLE=7000 DENEME=/root/destek-ortam/ana-yk/d2t2-eski
R=$1; t=${R%%:*}; shift; S=${*:-"yeni:ikiz:ikiz yeni:devirli:son deneme:devirli:once eski:devirli:b7 s253:devirli:s253"}
for x in $S; do
  IFS=: read -r kod tur ad <<< "$x"
  ( D=$PWD/tmp/g$t-$ad; mkdir -p "$D"; TMPDIR=$D bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 node g.mjs "$kod" "$tur" "cikti/g$t-$ad.json" "$R" > "cikti/g$t-$ad.txt" 2>&1; C=$?; echo "$ad çıkış $C $(cut -c1-160 "cikti/g$t-$ad.txt" | tail -1)" ) &
done
wait
