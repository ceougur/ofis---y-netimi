#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
N="timeout 200 node --disable-warning=ExperimentalWarning"; H=in,in,in,alacak,alis,stokiade,iade,insil,stoksil,borcsil,iptal
for a in kopya kopyak; do TAKSIT=1 $N tablo.mjs $K/$a > tablo-son-$a.txt 2>&1; echo "$a $(tail -1 tablo-son-$a.txt)"; done
./test-kos.sh $K/kopya kart-iki-kismen-258.test.mjs
$N eski-devir.mjs yaz $K/kopyab $K/tmp/eskiveri 2>&1 | tail -5; rm -rf tmp/ev1 tmp/ev2; cp -r tmp/eskiveri tmp/ev1; cp -r tmp/eskiveri tmp/ev2
for x in "kopyab ev1" "kopya ev2"; do set -- $x; echo "== $1"; $N eski-devir.mjs oku $K/$1 $K/tmp/$2 2>&1 | tail -8; done
echo ADIM1
./dene.sh y9 kopya 2 11 12 13 14 15
echo ADIM2
[ -f fi-bugun-101.json ] || ./kosu.sh bugun bugun 101 60 $H; ./dene60.sh y9 kopya 101
for t in 102 103; do ./kosu.sh bugun bugun $t 60 $H; ./dene60.sh y9 kopya $t; done
echo ADIM3
./test-kos.sh $K/kopya kart-kismen-bolunmus-257.test.mjs kart-kucultme-257.test.mjs $(grep -vE "kart-kismen|kart-kucultme" komsu.txt)
echo ADIM4
H=in,in,karttan,karttan,karttan,alacak,alis,stokiade,iade,insil
for t in 201 202; do for a in kopyab kopya kopyak; do ./kosu.sh $a $a $t 50 $H; done; echo "bugün → iş 1"; python3 -I bak.py fi-kopyab-$t.json fi-kopya-$t.json 0; echo "bugün → iş 1 + A"; python3 -I bak.py fi-kopyab-$t.json fi-kopyak-$t.json 3; done
echo ADIM5
cd $K/kopya; timeout 290 node --disable-warning=ExperimentalWarning test/ikiz/kos.mjs --tohum 5 --adet 300 2>&1 | tail -4
timeout 290 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --islem 1000 --tohum 4 2>&1 | tail -4
echo SON
