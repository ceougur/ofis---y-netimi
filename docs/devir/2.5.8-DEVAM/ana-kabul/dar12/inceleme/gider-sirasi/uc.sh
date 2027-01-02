#!/bin/bash
# uc.sh <betik> <tohum> <adet> <karışım>
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; D=$B/dar12/gider-sirasi
for a in birlesim3 rapor4 teklif-sunucu/eski; do bash /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar12/kos.sh gider-sirasi $D/$1.mjs $B/$a $2 $3 $4 2>&1 | tail -4; done
python3 -I $D/kars.py $D $4 $2 $1
