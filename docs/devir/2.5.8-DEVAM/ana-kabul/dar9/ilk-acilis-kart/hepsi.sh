#!/bin/bash
# bash hepsi.sh <tohum> <adet>: üç ağaç
K=/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh; D=/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar9/ilk-acilis-kart; S=/tmp/claude-0/s/464153500745/scratchpad/kabul258; v=$D/tmp/v$1
k() { for i in 1 2 3; do bash $K ilk-acilis-kart "$@"; c=$?; [ $c -eq 75 ] || return $c; done; }
[ -f $v/O.json ] || k $D/uret.mjs $S/teklif-sunucu/eski $v $1 $2 | head -1
k $D/uret.mjs $S/rapor4 $v-yeni $1 $2 | head -1
k $D/uret.mjs $S/dar7-agac $v-onceki $1 $2 | head -1
k $D/oku.mjs $S/rapor4 $v $v/yeni.json
k $D/oku.mjs $S/dar7-agac $v $v/onceki.json
python3 -I $D/karsilastir.py $v
