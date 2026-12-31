#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
for a in kopyat; do TAKSIT=1 timeout 200 node --disable-warning=ExperimentalWarning tablo.mjs $K/$a > tablo-son-$a.txt 2>&1; echo "$a $(tail -1 tablo-son-$a.txt)"; done; grep YANLIŞ tablo-son-kopyat.txt | cut -c1-60
./test-kos.sh $K/kopyat kart-iki-kismen-258.test.mjs c7b-tur3-kart-250.test.mjs kart-borc-iade-257.test.mjs
./dene.sh yJ kopyat 14 13 2 15 11 12; ./dene60.sh yJ kopyat 101 102 103
echo SON6
