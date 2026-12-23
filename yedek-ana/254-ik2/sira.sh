#!/bin/bash
# sira.sh <önek> <tohum:adet> "<türler>" — hedefli rastgele seri (f.mjs), her tür bir yer
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul} TMPDIR=$PWD/tmp ONCELIK=${ONCELIK:-4} YER_BEKLE=${YER_BEKLE:-7000}
for v in $3; do case $v in ikiz) k=yeni; m=ikiz;; *) k=$v; m=devirli;; esac
  bash /root/destek-ortam/yuk-yer.sh timeout -k 5 600 node f.mjs $k $m cikti/$1-$v.json $2 2>&1 | tail -3 | cut -c1-700; done
