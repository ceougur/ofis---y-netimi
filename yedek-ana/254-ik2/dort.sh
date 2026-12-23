#!/bin/bash
# dort.sh <betik c|d|e> <önek> "<türler>" — ikiz / eski (birlesik7) / yeni (t254-d1t2 + OLU-BAG) / s253 / deneme
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul} TMPDIR=$PWD/tmp ONCELIK=${ONCELIK:-3} YER_BEKLE=${YER_BEKLE:-3000}
for v in $3; do case $v in ikiz) k=yeni; m=ikiz;; *) k=$v; m=devirli;; esac
  bash /root/destek-ortam/yuk-yer.sh timeout -k 5 280 node $1.mjs $k $m cikti/$2-$v.json 2>&1 | tail -4 | cut -c1-900; done
