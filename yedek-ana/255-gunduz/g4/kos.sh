#!/bin/bash
# kos.sh <ağaç> <betik> <çıktı>  (incelemecinin betikleri, kendi klasörümde)
K=/root/destek-ortam/ana-yk/ek-tmp/g4; mkdir -p $K/tmp
export KOK=$1 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp ONCELIK=${ONCELIK:-3} YER_BEKLE=7000
cd $1 && bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SURE:-290} node --no-warnings $K/$2 > $K/$3 2>&1; e=$?; echo "CIKIS=$e" >> $K/$3; exit $e
