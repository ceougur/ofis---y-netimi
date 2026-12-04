#!/bin/bash
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
E=/home/user/ofis---y-netimi; Y=/dev/shm/ana-a611; O=$SP/ana-a611/hiz
i=0
for r in $E $Y $Y $E; do i=$((i+1)); ad=$([ $r = $E ] && echo eski || echo yeni)
  flock -x -w 3600 $SP/olcum.lock bash $SP/ana-kabul/betik/kabul.sh $r $O/kabul-$i-$ad.txt || echo "adım $i çıkış $?"
  tail -1 $O/kabul-$i-$ad.txt
done
