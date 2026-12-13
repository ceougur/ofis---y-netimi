#!/bin/bash
# dk-p2d P2d-a rastgele: TOHUM 1..N, YENİ kod (FARKLI çıkan tohum ESKİ kodla da koşulur).
D=$(cd "$(dirname "$0")" && pwd)
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a11e9de6eb7d5e0d9
for T in $(seq ${BAS:-1} ${SON:-24}); do
  echo "=== TOHUM $T YENI"; /root/destek-ortam/dk-p2d/kos.sh $YENI Europe/Istanbul $D/uret-r.mjs TOHUM=$T 2>&1 | grep -v "ExperimentalWarning\|trace-warnings\|^KOK"
done
