#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
for a in kopya kopyak; do TAKSIT=1 timeout 150 node --disable-warning=ExperimentalWarning tablo.mjs $K/$a > tablo-son-$a.txt 2>&1; echo "$a $(tail -1 tablo-son-$a.txt)"; done
./dene.sh y7 kopya 2 11 12 13 14 15
echo BITTI4
