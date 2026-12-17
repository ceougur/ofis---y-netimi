#!/bin/bash
# kullanım: kos.sh <kopya klasörü> <ad> <TZ> [desen]
DIR=$1; AD=$2; Z=$3; DESEN=$4
cd "$DIR" || exit 1
mkdir -p /root/destek-ortam/p345f/tmp /root/destek-ortam/p345f/kanit
ARGS=(--test --test-concurrency=1)
[ -n "$DESEN" ] && ARGS+=("--test-name-pattern=$DESEN")
TZ=$Z TMPDIR=/root/destek-ortam/p345f/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/p345f/kanit P345E_DOKUM=/root/destek-ortam/p345f/dokum/$AD.json \
  bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 2400 node tools/kanit.mjs kos "p345f-$AD" -- node "${ARGS[@]}" test/devir-p345e-matris-253.test.mjs > /root/destek-ortam/p345f/out-$AD.txt 2>&1
echo "$AD çıkış $?" >> /root/destek-ortam/p345f/durum.txt
