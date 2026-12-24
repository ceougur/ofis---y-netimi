#!/bin/bash
# surucu-kos.sh <ağaç> <etiket> <senaryolar> [tz]: muhasebe sürücüsü, seçilen senaryolar; çıktı ek-tmp/surucu-<etiket>/ ve ek-tmp/surucu-<etiket>.txt
A=$1; E=$2; S=$3; Z=${4:-UTC}; T=/root/destek-ortam/ana-yk/ek-tmp; mkdir -p $T/tmp-sr-$E; cd "$A" || exit 1
HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$T/tmp-sr-$E bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SURE:-900} node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$S" --tz "$Z" --cikti $T/surucu-$E --veri $T/tmp-sr-$E/veri --paralel 1 > $T/surucu-$E.txt 2>&1
K=$?; rm -rf $T/tmp-sr-$E; echo "surucu-$E çıkış $K"; tail -15 $T/surucu-$E.txt | cut -c1-260
