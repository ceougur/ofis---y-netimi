#!/bin/bash
# kos.sh <kod kökü> <etiket> <tz> <adet> <tohum…> : her tohum için dizi üret → model → program → karşılaştır (çıktı ek-tmp/ks53/hk-<etiket>-<tohum>-*.json)
K=$1; E=$2; Z=$3; N=$4; shift 4; H=/root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hakem; T=/root/destek-ortam/ana-yk/ek-tmp/ks53
for s in "$@"; do
  [ -s $T/hk-$s-$N.json ] || python3 -I $H/uret.py $s $N $T/hk-$s-$N.json > /dev/null || exit 1
  [ -s $T/hk-$s-$N-m.json ] || timeout 600 python3 -I $H/model.py $T/hk-$s-$N.json $T/hk-$s-$N-m.json > $T/hk-$s-$N-m.txt || exit 1
  KOK=$K TZ=$Z HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 YER=5 ONCELIK=${ONCELIK:-1} YUK_SINIR=6 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning $H/program.mjs $T/hk-$s-$N.json $T/hk-$E-$s-$N.json > $T/hk-$E-$s-$N.txt 2>&1; r=$?
  echo "$E tohum $s çıkış $r · $(tail -1 $T/hk-$E-$s-$N.txt | cut -c1-90) · $(python3 -I $H/karsilastir.py $T/hk-$s-$N.json $T/hk-$s-$N-m.json $T/hk-$E-$s-$N.json ${GOSTER:-2} | cut -c1-420)"
done
