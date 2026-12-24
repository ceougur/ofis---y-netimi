#!/bin/bash
D=/root/destek-ortam/dk-go-hesap
for m in "$@"; do HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$D/tmp ONCELIK=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 290 python3 -I $D/mut.py $m >> $D/out/mut-$1.txt 2>&1; echo "$m bitti $?" >> $D/out/mut-$1.txt; done
