#!/bin/bash
# dk-p2d (a)(b): C1 (2.5.3'ün kendi devri) + E1 / E2 (v2.5.2 verisi, dk-p2c'nin ürettiği klasörün KOPYASI) — YENİ (t253-p2e) ve ESKİ (t253-p2c), iki TZ.
D=$(cd "$(dirname "$0")" && pwd)
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a11e9de6eb7d5e0d9
ESKI=/root/destek-ortam/dk-p2d/eski
for Z in Europe/Istanbul UTC; do
  for KOD in YENI ESKI; do
    K=${!KOD}
    echo "=== C1 $KOD $Z"; /root/destek-ortam/dk-p2d/kos.sh $K $Z $D/uret-c.mjs KIP=C1 2>&1 | grep -v ExperimentalWarning
    for E in E1 E2; do
      echo "=== $E ac $KOD $Z"; /root/destek-ortam/dk-p2d/kos.sh $K $Z $D/ac.mjs SRC=/root/destek-ortam/dk-p2d/veri/dkp2c-$E 2>&1 | grep -v ExperimentalWarning
      echo "=== $E ikinci devir $KOD $Z"; /root/destek-ortam/dk-p2d/kos.sh $K $Z $D/ikinci-devir.mjs SRC=/root/destek-ortam/dk-p2d/veri/dkp2c-$E 2>&1 | grep -v ExperimentalWarning
    done
  done
done
