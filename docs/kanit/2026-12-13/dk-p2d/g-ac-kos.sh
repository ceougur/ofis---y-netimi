#!/bin/bash
# dk-p2d (c)(d): v2.5.2 ile devredilmiş G kiplerini (KOPYASIYLA) YENİ (t253-p2e) ve ESKİ (t253-p2c) kodla açar: liste, KDV Özeti, Geri Al → ön izleme, yeniden mahsup, mizan; ikinci devir.
D=$(cd "$(dirname "$0")" && pwd)
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a11e9de6eb7d5e0d9
ESKI=/root/destek-ortam/dk-p2d/eski
for Z in ${TZLER:-Europe/Istanbul UTC}; do
  for KOD in YENI ESKI; do
    K=${!KOD}
    for E in ${KIPLER:-G1 G2 G3 G7}; do
      echo "=== $E ac $KOD $Z"; /root/destek-ortam/dk-p2d/kos.sh $K $Z $D/ac.mjs SRC=/root/destek-ortam/dk-p2d/veri/v252/$E 2>&1 | grep -v "ExperimentalWarning\|trace-warnings\|^KOK\|açılış maddeleri"
      echo "=== $E ikinci devir $KOD $Z"; /root/destek-ortam/dk-p2d/kos.sh $K $Z $D/ikinci-devir.mjs SRC=/root/destek-ortam/dk-p2d/veri/v252/$E 2>&1 | grep -v "ExperimentalWarning\|trace-warnings"
    done
  done
done
