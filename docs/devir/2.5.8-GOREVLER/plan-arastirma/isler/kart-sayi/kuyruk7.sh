#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K
while ! grep -q BITTI9 kuyruk9.txt; do sleep 3; done
mv tmp/son.tap tmp/onceki.tap 2>/dev/null
./test-kos.sh $K/kopya kart-kismen-bolunmus-257.test.mjs kart-kucultme-257.test.mjs $(grep -vE "kart-kismen|kart-kucultme" komsu.txt)
echo BITTI7
