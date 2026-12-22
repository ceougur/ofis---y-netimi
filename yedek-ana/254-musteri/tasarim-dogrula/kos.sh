#!/bin/bash
# kos.sh — dogrula.mjs'i son3 (2.5.3 ile aynı program) ve v252'de (yayındaki 2.5.2) aynı anda koşar; çıktılar cikti/<ad>.out
D=$(cd "$(dirname "$0")" && pwd)
for ad in son3 v252; do
  ( mkdir -p "/root/destek-ortam/tmp-mi-$ad" && cd "/root/destek-ortam/ana-yk/$ad" && TMPDIR="/root/destek-ortam/tmp-mi-$ad" HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 NODE_PATH=/home/user/ofis---y-netimi/node_modules KOK="$PWD" \
    timeout 110 bash /root/destek-ortam/yuk-kilit.sh node "$D/dogrula.mjs" > "$D/cikti/$ad.out" 2>&1; echo "çıkış $?" >> "$D/cikti/$ad.out" ) &
done
wait
