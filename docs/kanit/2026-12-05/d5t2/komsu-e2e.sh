#!/bin/bash
# Komşu e2e parçası: komsu-e2e.sh <tz> <kısa> <dosya adı (test/e2e/ altında, .mjs'siz)...>  — her biri kendi kanit kaydı d5t2-k-<ad>-<kısa>; özet $S/d5t2/komsu-<kısa>.txt
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a7d92c4a2743f87d9
cd $W || exit 1
tz=$1; k=$2; shift 2
for f in "$@"; do
  mkdir -p $S/d5t2/ekran-k-$f-$k
  start=$(date +%s)
  D5_V251=/dev/shm/d5t2-v251 EKRAN_DIR=$S/d5t2/ekran-k-$f-$k bash $S/d5t2/kos.sh d5t2-k-$f-$k $tz 900 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > /dev/null
  rc=$?
  sure=$(( $(date +%s) - start ))
  ozet=$(grep -m1 "^\[kanit\] d5t2-k-" $S/d5t2/d5t2-k-$f-$k.log | cut -c1-200)
  echo "$f $k çıkış=$rc ${sure}sn | $ozet" >> $S/d5t2/komsu-$k.txt
done
echo parca-bitti
