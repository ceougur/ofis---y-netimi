#!/bin/bash
# kos.sh <betik adı> <sn>
B=/root/destek-ortam/dk-operator
export TMPDIR=$B/tmp PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$2" node "$B/betik/$1.mjs" > "$B/cikti/$1.txt" 2>&1
echo "$1 cikis $? yuk $(cut -d' ' -f1 /proc/loadavg)"
cut -c1-450 "$B/cikti/$1.txt"
