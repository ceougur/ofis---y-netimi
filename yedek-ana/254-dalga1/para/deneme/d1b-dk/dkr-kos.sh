#!/bin/bash
# dkr-kos.sh <kök ağaç> <etiket> <iş…>: bağımsız kontrolün (dk-d1b) rastgele / küçük hücre betiklerini verilen ağaçta koşar; çıktı ana-yk/para254-tmp/dkr/<iş>-<etiket>.json. İş: r<tohum> | ozel<1|2|3> | sen253 | sen252 | yen<tohum>-<253|252> (N=60)
K=$1; E=$2; shift 2; C=/root/destek-ortam/ana-yk/para254-tmp/dkr; mkdir -p "$C/tmp"; export ROOT=$K HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$C/tmp TZ=${TZ:-Europe/Istanbul}
cd /root/destek-ortam/dk-d1b/betik || exit 1
for i in "$@"; do export OUT=$C/$i-$E.json; unset OZEL SEED; b=rastgele.mjs
  case $i in r*) export SEED=${i#r} N=60;; ozel*) export OZEL=${i#ozel};; sen*) b=senaryo.mjs; export V=v2.5.${i#sen25};; yen*) b=yenile.mjs; x=${i#yen}; export SEED=${x%-*} N=60 V=v2.5.${x#*-25};; esac
  bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node $b > "$C/$i-$E.out" 2>&1; C=$?; echo "$(date -u +%H:%M) $i-$E çıkış $C · $(tail -1 "$C/$i-$E.out" | cut -c1-300)"; done
