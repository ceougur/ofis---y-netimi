#!/bin/bash
# kos.sh <ad> <sn> <betik>  (env geçer)
D=/root/destek-ortam/dk-go-hesap
HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$D/tmp ONCELIK=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 $2 node --disable-warning=ExperimentalWarning $D/b/$3 > $D/out/$1.txt 2>&1
echo "ÇIKIŞ $?" >> $D/out/$1.txt
