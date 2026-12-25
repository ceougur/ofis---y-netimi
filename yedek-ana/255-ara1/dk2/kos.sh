#!/bin/bash
# kos.sh <çıktı adı> <sn> <komut…> : dk-inceleme-2 bulgularının ana oturumda yeniden üretimi; çıktı ek-tmp/dk2/<ad>.txt
O=/root/destek-ortam/ana-yk/ek-tmp/dk2; c=$1; sn=$2; shift 2; mkdir -p $O/tmp-$c
HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$O/tmp-$c ONCELIK=${ONCELIK:-4} YER=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 $sn "$@" > $O/$c.txt 2>&1
echo "CIKIS $?" >> $O/$c.txt; echo "$(date -u +%T) $c $(tail -1 $O/$c.txt)"
