#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
N="timeout 280 node --disable-warning=ExperimentalWarning"
for a in kopyat kopyak; do TAKSIT=1 $N tablo.mjs $K/$a > tablo-son-$a.txt 2>&1; echo "$a $(tail -1 tablo-son-$a.txt)"; grep " 36 " tablo-son-$a.txt | cut -c1-200; done
./test-kos.sh $K/kopyat kart-iki-kismen-258.test.mjs c7b-tur3-kart-250.test.mjs kart-borc-iade-257.test.mjs kart-kismen-bolunmus-257.test.mjs kart-borc-gorunum-257.test.mjs kart-bolunmemis-257.test.mjs
echo "== TABLO SONU"
H=in,in,karttan,karttan,karttan,alacak,alis,stokiade,iade,insil
for t in 202 201; do for a in kopyat kopyak; do ./kosu.sh $a $a $t 50 $H; done; echo "bugün → düzeltme"; python3 -I bak.py fi-kopyab-$t.json fi-kopyat-$t.json 0; echo "bugün → düzeltme + A"; python3 -I bak.py fi-kopyab-$t.json fi-kopyak-$t.json 0; done
./dene.sh yL kopyat 14 13 2 15 11 12; ./dene60.sh yL kopyat 101 102 103
H=in,in,in,alacak,alis,stokiade,stokiade,iade,insil,stoksil
export KARTSIZ=1; for t in 301 302; do ./kosu.sh kopyat kkopyat $t 50 $H; python3 -I bak.py fi-kkopyab-$t.json fi-kkopyat-$t.json 0; done; unset KARTSIZ
./test-kos.sh $K/kopyat $(grep -v "kart-kismen\|kart-borc-iade\|kart-borc-gorunum\|kart-bolunmemis\|c7b-tur3-kart" komsu.txt)
echo SON9
