#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
N="timeout 150 node --disable-warning=ExperimentalWarning"
for a in v256 kopya kopyat kopyak; do TAKSIT=1 $N tablo.mjs $K/$a > tablo-son-$a.txt 2>&1; echo "$a $(tail -1 tablo-son-$a.txt)"; done
cp kopya/test/kart-iki-kismen-258.test.mjs tmp/yeni.mjs
./test-kos.sh $K/kopya kart-iki-kismen-258.test.mjs
H=in,in,in,alacak,alis,stokiade,iade,insil,stoksil,borcsil,iptal
./kosu.sh kopya y5 2 50; python3 -I bak.py fi-bugun-2.json fi-y5-2.json 0
./kosu.sh kopya y5 12 50 $H; python3 -I bak.py fi-bugun-12.json fi-y5-12.json 4
for t in 13 14 15; do ./kosu.sh bugun bugun $t 50 $H; ./kosu.sh kopya y5 $t 50 $H; python3 -I bak.py fi-bugun-$t.json fi-y5-$t.json 3; done
echo BITTI
