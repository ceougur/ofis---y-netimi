#!/bin/bash
# kos.sh <çıktı> <sn> <komut...>
D=/root/destek-ortam/dk-son-5; cik=$1; sn=$2; shift 2
cd "$D" && HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$D/tmp ONCELIK=5 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$sn" "$@" > "$D/$cik.txt" 2>&1
k=$?; echo "ÇIKIŞ $k" >> "$D/$cik.txt"; tail -40 "$D/$cik.txt" | cut -c1-420; exit $k
