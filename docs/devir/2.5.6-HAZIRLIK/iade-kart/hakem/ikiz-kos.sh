#!/bin/bash
# ikiz-kos.sh <kod kökü> <etiket> <tz> <adet> <tohum…> : devirsiz ve devirli, ikisi de modele karşı
K=$1; E=$2; Z=$3; N=$4; shift 4; H=/root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hakem; T=/root/destek-ortam/ana-yk/ek-tmp/ks53
for s in "$@"; do
  [ -s $T/ik-$s-$N.json ] || python3 -I $H/uret.py $s $N $T/ik-$s-$N.json > /dev/null || exit 1
  [ -s $T/ik-$s-$N-m.json ] || timeout 600 python3 -I $H/model.py $T/ik-$s-$N.json $T/ik-$s-$N-m.json > $T/ik-$s-$N-m.txt || exit 1
  for v in 0 1; do KOK=$K TZ=$Z HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 YER=5 ONCELIK=${ONCELIK:-2} YUK_SINIR=6 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning $H/ikiz.mjs $T/ik-$s-$N.json $T/ik-$E-$s-$N-$v.json $v > $T/ik-$E-$s-$N-$v.txt 2>&1; r=$?
    echo "$E tohum $s devirli=$v çıkış $r · $(tail -1 $T/ik-$E-$s-$N-$v.txt | cut -c1-60) · $(python3 -I $H/karsilastir.py $T/ik-$s-$N.json $T/ik-$s-$N-m.json $T/ik-$E-$s-$N-$v.json ${GOSTER:-3} | cut -c1-420)"; done
done
