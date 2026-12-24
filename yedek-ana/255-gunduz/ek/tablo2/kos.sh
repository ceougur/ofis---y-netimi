#!/bin/bash
# kos.sh <ad> <sn> <betik> [arg] — tablo bulgularının ana oturumdaki yeniden üretimi (KOK = program ağacı)
D=/root/destek-ortam/ana-yk/ek-tmp/tablo2; ad=$1; sn=$2; shift 2
cd $D && LANG=tr_TR.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$D/tmp ONCELIK=${ONCELIK:-4} YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 $sn node --disable-warning=ExperimentalWarning "$@" > $D/log/$ad.log 2>&1; c=$?; echo "ÇIKIŞ $c" >> $D/log/$ad.log; exit $c
