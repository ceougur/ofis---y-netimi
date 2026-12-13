#!/bin/bash
# dk-p2d (c)(d): 2.5.3'ün KENDİ devri — G kipleri YENİ ve ESKİ kodun API'siyle; devirli ↔ devirsiz eş (Ocak 2027 mahsubu, mizan, KDV Özeti, kaynağın devir ön izlemesi).
D=$(cd "$(dirname "$0")" && pwd)
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a11e9de6eb7d5e0d9
ESKI=/root/destek-ortam/dk-p2d/eski
Z=${Z:-Europe/Istanbul}
for KOD in ${KODLAR:-YENI ESKI}; do
  K=${!KOD}
  for KIP in ${KIPLER:-G1 G1b G3 G4 G5 G6}; do
    echo "=== $KIP $KOD $Z"; /root/destek-ortam/dk-p2d/kos.sh $K $Z $D/uret-g.mjs KIP=$KIP 2>&1 | grep -v "ExperimentalWarning\|trace-warnings\|^KOK"
  done
  for KIP in G2 G7; do
    echo "=== $KIP IPTAL=2 $KOD $Z"; /root/destek-ortam/dk-p2d/kos.sh $K $Z $D/uret-g.mjs KIP=$KIP IPTAL=2 2>&1 | grep -v "ExperimentalWarning\|trace-warnings\|^KOK"
  done
done
