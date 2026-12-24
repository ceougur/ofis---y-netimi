#!/bin/bash
# Dar yol denemesi (nr-255; birleşmez): yalnız kilidin kestiği kısım; örnekler + Ocak ölçümü + ilgili testler
cd /root/destek-ortam/ana-yk/ek-tmp; A=/root/destek-ortam/ana-yk/nr-255; mkdir -p tmp-y1h
export TMPDIR=$PWD/tmp-y1h HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1
ONCELIK=3 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 280 node y1c.mjs $A > y1h.txt 2>&1; echo "örnekler çıkış $?"; grep -vE "^\s+RET" y1h.txt | cut -c1-190
ONCELIK=3 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 200 node y1g.mjs $A > y1i.txt 2>&1; echo "Ocak ölçümü çıkış $?"; awk '/guncel/{f=1} f' y1i.txt | cut -c1-200
L=$(cd $A && grep -rlE "S-255-19|S-255-7|S-255-29" test/*.test.mjs | tr '\n' ' ')
ES=2 SURE=900 ONCELIK=4 bash kos.sh $A y1-dar-testler $L
