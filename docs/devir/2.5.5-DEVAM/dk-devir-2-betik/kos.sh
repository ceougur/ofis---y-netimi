#!/bin/bash
# kos.sh <ad> <kok> <sn> <betik>
D=/root/destek-ortam/dk-devir-2; export KOK=$2 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$D/tmp ONCELIK=5 YER=4 YER_BEKLE=7000 TZ=${TZ:-Europe/Istanbul}
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 $3 node $D/b/$4 > $D/b/$1.log 2>&1; echo "CIKIS $?" >> $D/b/$1.log
