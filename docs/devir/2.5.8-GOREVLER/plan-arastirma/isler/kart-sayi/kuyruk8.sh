#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while ! grep -q BITTI7 kuyruk7.txt; do sleep 3; done
H=in,in,karttan,karttan,karttan,alacak,alis,stokiade,iade,insil
for t in 201 202; do for a in kopyab kopya kopyak; do ./kosu.sh $a $a $t 50 $H; done; echo "bugün → iş 1"; python3 -I bak.py fi-kopyab-$t.json fi-kopya-$t.json 0; echo "bugün → iş 1 + A"; python3 -I bak.py fi-kopyab-$t.json fi-kopyak-$t.json 3; done
cd $K/kopya; timeout 290 node --disable-warning=ExperimentalWarning test/ikiz/kos.mjs --tohum 5 --adet 300 2>&1 | tail -4
timeout 290 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --islem 1000 --tohum 4 2>&1 | tail -4
echo BITTI8
