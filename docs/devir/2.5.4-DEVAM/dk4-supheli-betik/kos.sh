#!/bin/bash
# kos.sh <sn> <json> — kendi koşularım aynı anda en çok 2
export TMPDIR=/root/destek-ortam/dk4-supheli/tmp ONCELIK=3 YER_BEKLE=3000 HUKUK_LICENSE_URL=http://127.0.0.1:9
while :; do for i in 1 2; do exec 7>"/root/destek-ortam/dk4-supheli/kendi-$i.lock"; flock -n 7 && break 2; done; sleep 1; done
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$1" node --disable-warning=ExperimentalWarning /root/destek-ortam/dk4-supheli/betik/seri.mjs "$2" 7>&-; echo "çıkış $?"
