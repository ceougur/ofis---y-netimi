#!/bin/bash
# denekos.sh <girdi.json> <kip> <çıktı.json>: düzeltme denemesi (deneme/) ağacında
W=/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar9/sira-iade
for i in 1 2 3 4 5 6; do bash /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh sira-iade $W/surucu.mjs $W/deneme $2 $1 $3 > $W/tmp/dk.txt 2>&1; c=$?; [ $c = 75 ] || break; done; grep -E "bitti|Error" $W/tmp/dk.txt | cut -c1-200
