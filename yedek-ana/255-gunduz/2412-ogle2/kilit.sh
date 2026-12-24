#!/bin/bash
# v.sh <okuyan ağaç…>: 2.5.4 yazar, her ağaç kendi kopyasında okur
B=/root/destek-ortam/ana-yk; D=$(mktemp -d $B/ek-tmp/geri/veri-XXXX); export TMPDIR=$D HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul
echo "== 2.5.4 (yazan)"; AGAC=$B/rest-dene VERI=$D/v ASAMA=yaz node $B/ek-tmp/geri/kilit.mjs 2>&1 | tail -30
for a in "$@"; do rm -rf $D/k; cp -r $D/v $D/k; echo "== $a"; AGAC=$B/$a VERI=$D/k ASAMA=oku node $B/ek-tmp/geri/kilit.mjs 2>&1 | tail -34; done; rm -rf "$D"
