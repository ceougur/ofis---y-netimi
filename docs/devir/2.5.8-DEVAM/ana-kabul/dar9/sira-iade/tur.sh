#!/bin/bash
# tur.sh <tür> <tohum> <adet> <kipler> [ağaçlar]  — üretir, koşar, çıktıyı t-<tür>-<tohum>-<ağaç>-<kip>.json yazar
W=/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar9/sira-iade;B=/tmp/claude-0/s/464153500745/scratchpad/kabul258
U=uret; [[ $1 = 134* ]] && U=uret134; [[ $1 = kart* ]] && U=uretkart; [[ $1 = karma* ]] && U=uretkarma; node $W/$U.mjs $1 $2 $3 $W/t-$1-$2.json || exit 1
for kip in $4; do for t in ${5:-rapor4 dar7-agac teklif-sunucu/eski}; do
 for dene in 1 2 3 4 5 6; do
  bash /home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar9/kos.sh sira-iade $W/surucu.mjs $B/$t $kip $W/t-$1-$2.json $W/t-$1-$2-$(basename $t)-$kip.json > $W/tmp/son-$1-$2.txt 2>&1; c=$?
  [ $c = 75 ] || break
 done
 echo "$1 $2 $(basename $t) $kip çıkış=$c $(grep -E '^bitti|Error' $W/tmp/son-$1-$2.txt | cut -c1-300)"
done; done
