#!/bin/bash
# SON KOD — zincir B: devir gerçek veri üç tohum, verilen TZ (her tohum kendi sınırıyla — ders 55).
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit-k1
L=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/olcum.lock
TZV=$1
K=$2
cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a532fd824fd23d232 || exit 1
for t in 11 7 23; do
  cat /proc/loadavg
  TZ=$TZV HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$S/kanit timeout -k 5 1900 flock -s -w 3600 $L node tools/kanit.mjs kos kilit-gercek-veri-$K-t$t -- node test/devir-d3-gercek-veri.mjs --eski /dev/shm/kilit-k1/v250 --tohum $t > $S/gv-$K-t$t.log 2>&1
  echo "gercek-veri $K t$t çıkış $?"
done
