#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while pgrep -f "test-kos.sh $K/kopya" >/dev/null; do sleep 2; done
timeout 100 node --disable-warning=ExperimentalWarning tablo.mjs $K/v256 > tablo-256.txt 2>&1
H=in,in,in,alacak,alis,stokiade,iade,insil,stoksil,borcsil,iptal
for t in 11 12 13; do ./kosu.sh bugun bugun $t 50 $H; ./kosu.sh kopya y4 $t 50 $H; python3 -I bak.py fi-bugun-$t.json fi-y4-$t.json 0; done
