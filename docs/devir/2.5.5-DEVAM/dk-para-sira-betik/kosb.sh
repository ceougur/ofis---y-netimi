#!/bin/bash
sn=$1; cikti=$2; shift 2
HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/dk-para-sira/tmp ONCELIK=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 $sn bash "$@" > $cikti 2>&1; echo "CIKIS $?" >> $cikti
