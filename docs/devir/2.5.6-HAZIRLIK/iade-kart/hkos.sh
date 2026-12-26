#!/bin/bash
# hkos.sh <kod kökü> <etiket> : bütün diziler, çıktı h/
K=$1; E=$2; H=/root/destek-ortam/ana-yedek/yedek-ana/255-ara1/hakem; T=/root/destek-ortam/yer-iade-kart-bul/h
export KOK=$K TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 YER=4 ONCELIK=6 YER_BEKLE=7000 TMPDIR=/root/destek-ortam/yer-iade-kart-bul/tmp
for s in 11 12 13 14 15; do bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node $H/program.mjs $T/hk-$s-300.json $T/hk-$E-$s-300.json > $T/hk-$E-$s.txt 2>&1; echo "hk $s çıkış $? $(tail -1 $T/hk-$E-$s.txt | cut -c1-80)"; done
for s in 31 32 33 34; do for v in 0 1; do bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node $H/ikiz.mjs $T/ik-$s-120.json $T/ik-$E-$s-120-$v.json $v > $T/ik-$E-$s-$v.txt 2>&1; echo "ik $s-$v çıkış $? $(tail -1 $T/ik-$E-$s-$v.txt | cut -c1-80)"; done; done
echo BITTI
