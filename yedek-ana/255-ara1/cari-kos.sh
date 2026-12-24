#!/bin/bash
# cari-kos.sh <ağaç> <etiket> <tz> <argümanlar…>: cari modeli ↔ program; çıktı ek-tmp/cari-<etiket>.txt ve ek-tmp/cari-<etiket>/
A=$1; E=$2; Z=$3; shift 3; T=/root/destek-ortam/ana-yk/ek-tmp; mkdir -p $T/tmp-cari-$E; cd "$A" || exit 1
TZ=$Z HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$T/tmp-cari-$E YER=${YER:-4} ONCELIK=${ONCELIK:-5} YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SURE:-7000} node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs "$@" --cikti $T/cari-$E > $T/cari-$E.txt 2>&1
K=$?; rm -rf $T/tmp-cari-$E; echo "cari-$E çıkış $K"; tail -n ${SATIR:-12} $T/cari-$E.txt | cut -c1-260
