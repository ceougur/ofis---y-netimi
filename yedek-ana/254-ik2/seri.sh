#!/bin/bash
# seri.sh <kod> "<önek:tohum:adet:kart:ek:SUP> …" — bağımsız kontrolün serileri, verilen kodla (devirli); çıktı r/<önek><tohum>-<kod>.json
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul} TMPDIR=$PWD/tmp ONCELIK=${ONCELIK:-4} YER_BEKLE=${YER_BEKLE:-7000}
for x in $2; do IFS=: read -r a t n k e S <<< "$x"
  SUP=${S:-0.3} bash /root/destek-ortam/yuk-yer.sh timeout -k 5 420 node kos.mjs $1 devirli $t $n $k ${R:-r}/$a$t-$1.json $e 2>&1 | tail -3 | cut -c1-700; done
