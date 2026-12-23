#!/bin/bash
# kos.sh <ağaç yolu> <mod siz|li|li2> <girdi> <etiket>
K=/root/destek-ortam/ana-yk/ek-tmp/kg; mkdir -p $K/tmp/$4
export AGAC=$1 MOD=$2 HUCRE=$K/$3.json CIKTI=$K/$3-$4.json TMPDIR=$K/tmp/$4 ONCELIK=2 YER_BEKLE=3000 HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=${TZ:-Europe/Istanbul}
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SURE:-280} node --no-warnings $K/kosucu.mjs > $K/$3-$4.log 2>&1; echo "$3-$4 çıkış $?"
