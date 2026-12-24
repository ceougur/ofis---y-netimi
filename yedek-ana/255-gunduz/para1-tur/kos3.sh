#!/bin/bash
cd "$1" || exit 1; IKINCI=1 AGAC=$1 DOK=$2 HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=/root/destek-ortam/ana-yk/ek-tmp/p1dene/tmp ONCELIK=1 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 250 node /root/destek-ortam/ana-yk/ek-tmp/p1dene/k2.mjs 2>&1 | cut -c1-900
