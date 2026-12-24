#!/bin/bash
# dk-gunluk-3'ün üç bulgusunu kendi ağacımda üretir (aday-255 = birleşik kod)
A=/root/destek-ortam/ana-yk/aday-255; B=/root/destek-ortam/dk-gunluk-3/b; T=/root/destek-ortam/ana-yk/ek-tmp/tmp-gg3; mkdir -p $T; export TMPDIR=$T HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul
cd $A
for x in iptal254 begin devir2; do echo "== $x"; ONCELIK=${ONCELIK:-2} bash /root/destek-ortam/yuk-yer.sh timeout -k 5 150 node $B/$x.mjs $A 2>&1 | tail -14 | cut -c1-330; done; rm -rf /root/destek-ortam/ana-yk/ek-tmp/tmp-gg3; echo BİTTİ
