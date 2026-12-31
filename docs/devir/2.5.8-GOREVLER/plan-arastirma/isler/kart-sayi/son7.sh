#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
N="timeout 280 node --disable-warning=ExperimentalWarning"
while ! grep -aqx SON6 son6.txt; do sleep 2; done
echo "== iki-kismen-kart"; $N /home/user/ofis---y-netimi/docs/devir/2.5.7-DENETIM/ornek/iki-kismen-kart.mjs $K/kopyat 2>&1 | tail -9
rm -rf tmp/ev3; cp -r tmp/eskiveri tmp/ev3; echo "== eski devirli dosya"; $N eski-devir.mjs oku $K/kopyat $K/tmp/ev3 2>&1 | tail -8
H=in,in,in,alacak,alis,stokiade,stokiade,iade,insil,stoksil
export KARTSIZ=1; for t in 301 302; do for a in kopyab kopyat; do ./kosu.sh $a k$a $t 50 $H; done; python3 -I bak.py fi-kkopyab-$t.json fi-kkopyat-$t.json 0; done; unset KARTSIZ
TAKSIT=1 $N tablo.mjs $K/kopyak > tablo-son-kopyak.txt 2>&1; echo "kopyak $(tail -1 tablo-son-kopyak.txt)"; grep YANLIŞ tablo-son-kopyak.txt | cut -c1-200
H=in,in,karttan,karttan,karttan,alacak,alis,stokiade,iade,insil
for t in 201 202; do for a in kopyab kopyat kopyak; do ./kosu.sh $a $a $t 50 $H; done; echo "bugün → düzeltme"; python3 -I bak.py fi-kopyab-$t.json fi-kopyat-$t.json 0; echo "bugün → düzeltme + A"; python3 -I bak.py fi-kopyab-$t.json fi-kopyak-$t.json 0; done
echo SON7
