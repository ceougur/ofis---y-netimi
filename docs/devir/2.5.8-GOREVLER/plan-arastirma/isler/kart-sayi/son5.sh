#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while ! grep -qx "SON4" son4.txt; do sleep 2; done
TAKSIT=1 timeout 200 node --disable-warning=ExperimentalWarning tablo.mjs $K/kopyak > tablo-son-kopyak.txt 2>&1; tail -1 tablo-son-kopyak.txt; grep YANLIŞ tablo-son-kopyak.txt | cut -c1-200
cp -r tmp/eskiveri tmp/ev3; echo "== eski devirli dosya, son kod"; timeout 200 node --disable-warning=ExperimentalWarning eski-devir.mjs oku $K/kopyat $K/tmp/ev3 2>&1 | tail -8
H=in,in,karttan,karttan,karttan,alacak,alis,stokiade,iade,insil
for t in 201 202; do for a in kopyab kopyat kopyak; do ./kosu.sh $a $a $t 50 $H; done; echo "bugün → düzeltme"; python3 -I bak.py fi-kopyab-$t.json fi-kopyat-$t.json 0; echo "bugün → düzeltme + A"; python3 -I bak.py fi-kopyab-$t.json fi-kopyak-$t.json 0; done
cd kopyat; timeout 290 node --disable-warning=ExperimentalWarning test/ikiz/kos.mjs --tohum 5 --adet 300 2>&1 | tail -3 | cut -c1-300
timeout 290 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --islem 1000 --tohum 4 2>&1 | tail -3 | cut -c1-300
echo SON5
