#!/bin/bash
# cari-parca.sh <ağaç> <etiket> <tz> <parça sayısı>: bütün cari senaryoları (mutasyonsuz) parçalar hâlinde, ortak sırada yan yana; özet her parçanın son satırı. Rastgele tohumlar ayrı parça.
A=$1; E=$2; Z=$3; N=$4; T=/root/destek-ortam/ana-yk/ek-tmp; cd "$A" || exit 1
ls test/bagimsiz/cari/senaryolar/*.json > $T/cari-liste-$E.txt
for i in $(seq 0 $((N-1))); do ( mkdir -p $T/tmp-cp-$E-$i; L=$(awk -v n=$N -v i=$i 'NR%n==i' $T/cari-liste-$E.txt | tr '\n' ' ')
  TZ=$Z HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$T/tmp-cp-$E-$i ONCELIK=${ONCELIK:-5} YER=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 3000 node test/bagimsiz/cari/kos.mjs $L --mutasyonsuz --cikti $T/cari-$E-$i > $T/cari-$E-$i.txt 2>&1
  echo "$(date -u +%H:%M:%S) parça $i çıkış $? · $(grep 'denetim geçti' $T/cari-$E-$i.txt | tail -1)"; rm -rf $T/tmp-cp-$E-$i ) & done
( mkdir -p $T/tmp-cp-$E-t; TZ=$Z HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$T/tmp-cp-$E-t ONCELIK=${ONCELIK:-5} YER=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 3000 node test/bagimsiz/cari/kos.mjs --tohum 1-2 --mutasyonsuz --cikti $T/cari-$E-t > $T/cari-$E-t.txt 2>&1
  echo "$(date -u +%H:%M:%S) rastgele çıkış $? · $(grep 'denetim geçti' $T/cari-$E-t.txt | tail -1)"; rm -rf $T/tmp-cp-$E-t ) &
wait
