#!/bin/bash
D=/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar9/gider-sirasi; S=/tmp/claude-0/s/464153500745/scratchpad/kabul258
for mt in "$@"; do m=${mt%%:*}; t=${mt##*:}; for a in rapor4 dar7-agac; do for d in 1 2 3 4 5 6; do bash /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh gider-sirasi $D/rastgele.mjs $S/$a $t 80 $m $D/r-$m-$t-$a.json > $D/seri-son.txt 2>&1; [ $? -ne 75 ] && break; done; echo "$mt $a $(tail -2 $D/seri-son.txt | tr '\n' ' ')"; done; done
