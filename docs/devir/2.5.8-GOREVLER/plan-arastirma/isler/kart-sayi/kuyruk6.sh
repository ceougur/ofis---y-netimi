#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while ! grep -q BITTI5 kuyruk5.txt; do sleep 2; done
H=in,in,in,alacak,alis,stokiade,iade,insil,stoksil,borcsil,iptal
for a in kopyab kopya kopyat kopyak; do TAKSIT=1 timeout 150 node --disable-warning=ExperimentalWarning tablo.mjs $K/$a > tablo-son-$a.txt 2>&1; echo "$a $(tail -1 tablo-son-$a.txt)"; done
./test-kos.sh $K/kopyab kart-iki-kismen-258.test.mjs; ./test-kos.sh $K/kopya kart-iki-kismen-258.test.mjs
./dene.sh y8 kopya 2 11 12 13 14 15
for t in 101 102 103 104; do ./kosu.sh bugun bugun $t 60 $H; ./dene60.sh y8 kopya $t; done
echo BITTI6
