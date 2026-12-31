#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while ! grep -q "^SON3" son3.txt; do sleep 2; done
TAKSIT=1 timeout 200 node --disable-warning=ExperimentalWarning tablo.mjs $K/kopyat > tablo-son-kopyat.txt 2>&1; tail -1 tablo-son-kopyat.txt; diff tablo-son-kopya.txt tablo-son-kopyat.txt | cut -c1-260
./test-kos.sh $K/kopyat kart-iki-kismen-258.test.mjs
./dene.sh yF kopyat 2 11 12 13 14 15; ./dene60.sh yF kopyat 101 102 103
echo SON4A
./test-kos.sh $K/kopyat $(cat komsu.txt)
echo SON4
