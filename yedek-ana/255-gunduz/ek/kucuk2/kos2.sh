#!/bin/bash
# kos2.sh — dk-kucuk-e'nin betiklerinin kendi kopyam, düzeltilmiş kodda (kucuk-e-255 = 0856c9717)
cd /root/destek-ortam/ana-yk/ek-tmp/kucuk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/ek-tmp/kucuk2/tmp ONCELIK=4 YER_BEKLE=7000
export NODE_PATH=/home/user/ofis---y-netimi/node_modules
for satir in "b1 eski 280" "b4 yeni 200" "b6 yeni 120" "b8 yeni 120" "k5b eski 280"; do
  set -- $satir
  bash /root/destek-ortam/yuk-yer.sh timeout -k 5 $3 node $1.mjs $2 > log/$1.log 2>&1; C=$?
  echo "$1 cikis $C"
done
