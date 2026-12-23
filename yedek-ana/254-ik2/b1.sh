#!/bin/bash
# b1.sh "<kod tür etiket[ eskidevir]> …" — B1 / R örnekleri; DENEME = atılacak kopya
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul ONCELIK=${ONCELIK:-3} YER_BEKLE=7000
for x in "$@"; do set -- $x; D=/root/destek-ortam/ana-yk/b1-dene; K=$1; [ "$1" = once ] && { D=/root/destek-ortam/ana-yk/d2t2-eski; K=deneme; }
  mkdir -p tmp/b1-$3; DENEME=$D TMPDIR=$PWD/tmp/b1-$3 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 600 node b1.mjs $K $2 cikti/b1-$3.json $4 2>&1 | tail -2 | cut -c1-600; done
