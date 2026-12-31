#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
Z=/home/user/ofis---y-netimi/docs/devir/2.5.7-DENETIM/ornek; N="timeout 290 node --disable-warning=ExperimentalWarning"
while ! grep -aqx SON9 son9.txt; do sleep 2; done
for f in soru k22b k23 k2463 k31 k67 k7n k92 n102; do DIZI=$Z/$f.json $N $Z/fuzz.mjs $K/kopyat 1 1 > ornek-$f-son.txt 2>&1; echo "$f değişen satır $(diff ornek-$f-kopyab.txt ornek-$f-son.txt | grep -c '^>')"; done
tail -3 ornek-k31-son.txt | cut -c1-400
for t in 24 31 33 41; do INV=1 $N $Z/fuzz.mjs $K/kopyat $t 60 2>&1 | tail -1 | cut -c1-200; done
rm -rf tmp/ev4; cp -r tmp/eskiveri tmp/ev4; $N eski-devir.mjs oku $K/kopyat $K/tmp/ev4 2>&1 | tail -7
$N $Z/iki-kismen-kart.mjs $K/kopyat 2>&1 | grep -c FARK
$N borcsuz-kart.mjs $K/kopyat 2>&1 | tail -4
cd $K/kopyat; $N test/ikiz/kos.mjs --tohum 5 --adet 200 2>&1 | tail -3 | cut -c1-300; $N test/mutabakat/kos.mjs --islem 1000 --tohum 4 2>&1 | tail -3 | cut -c1-300
echo SON10
