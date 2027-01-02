#!/bin/bash
D=/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar9/gider-sirasi; S=/tmp/claude-0/s/464153500745/scratchpad/kabul258
for a in rapor4 dar7-agac teklif-sunucu/eski; do f=$D/$1-$(basename $a).txt; for d in 1 2 3; do bash /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh gider-sirasi $D/$1.mjs $S/$a > $f 2>&1; [ $? -ne 75 ] && break; done; echo "== $a"; tail -40 $f; done
