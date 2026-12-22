#!/bin/bash
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a96d7d0295c487404
F=$W/server/lib/obligation-queue.mjs
cp $F /root/destek-ortam/p345f/oq-aday.mjs
for m in A2 A3 A4; do
  cp /root/destek-ortam/p345f/oq-aday.mjs $F
  python3 -I /root/destek-ortam/p345f/mutant.py $F $m || { echo "$m uygulanamadı" >> /root/destek-ortam/p345f/durum.txt; continue; }
  diff -u /root/destek-ortam/p345f/oq-aday.mjs $F > /root/destek-ortam/p345f/mut-$m.diff
  bash /root/destek-ortam/p345f/kos.sh $W mut-$m-utc UTC
done
cp /root/destek-ortam/p345f/oq-aday.mjs $F
echo "mutantlar bitti" >> /root/destek-ortam/p345f/durum.txt
