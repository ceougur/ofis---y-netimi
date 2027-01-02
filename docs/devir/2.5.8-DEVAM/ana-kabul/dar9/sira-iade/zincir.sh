#!/bin/bash
W=/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar9/sira-iade; cd $W
while [ $(wc -l < tur2.log) -lt 18 ]; do sleep 5; done
./tur.sh kart 1 25 acik
./tur.sh yon 4 40 devir rapor4
./tur.sh iade 6 30 "acik kilit devir" "rapor4 dar7-agac"
./tur.sh kart 1 25 "kilit devir" rapor4
