#!/bin/bash
# kos.sh <sn> <json> — bir seri koşusu (sıra yük yerinden)
export TMPDIR=/root/destek-ortam/ana-yk/ek-tmp/son5-seri/tmp ONCELIK=${ONCELIK:-3} YER_BEKLE=7000 HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$1" node /root/destek-ortam/ana-yk/ek-tmp/son5-seri/seri.mjs "$2"; C=$?; echo "çıkış $C"
