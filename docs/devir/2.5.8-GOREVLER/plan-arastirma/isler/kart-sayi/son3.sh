#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
TAKSIT=1 timeout 200 node --disable-warning=ExperimentalWarning tablo.mjs $K/kopyad > tablo-son-kopyad.txt 2>&1; tail -1 tablo-son-kopyad.txt; diff tablo-son-kopya.txt tablo-son-kopyad.txt | cut -c1-260
./test-kos.sh $K/kopyad kart-iki-kismen-258.test.mjs
./dene.sh y10 kopyad 2 11 12 13 14 15; ./dene60.sh y10 kopyad 101 102 103
echo SON3
