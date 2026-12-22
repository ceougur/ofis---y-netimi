#!/bin/bash
# Beş para denemesi birlikte (D1b + D1 + D5 + P1 EKİ + D4): 215 komşu test dosyası, iki liste aynı anda.
P=/root/destek-ortam/254-hazirlik/dalga1/para; cd $P; Y=/root/destek-ortam/yuk-yer.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1
for n in 1 2; do ( mkdir -p $P/tmp/bt$n; TMPDIR=$P/tmp/bt$n KOK=$P/birlesik bash $Y timeout -k 5 1500 node deneme/test.mjs $(cat deneme/liste$n) > $P/deneme/birlesik-komsu-$n.out 2>&1; echo "çıkış $?" >> $P/deneme/birlesik-komsu-$n.out ) & done; wait
