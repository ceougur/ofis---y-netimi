#!/bin/bash
# dk-p2d P2d-e: 2.5.2'de Ocak'ı Geri Al edilmiş (ADIM=1) ve Şubat'ı da mahsuplu (ADIM=2) E2 / G7 dosyaları — YENİ ve ESKİ kodla.
D=$(cd "$(dirname "$0")" && pwd)
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a11e9de6eb7d5e0d9
ESKI=/root/destek-ortam/dk-p2d/eski
V=/root/destek-ortam/dk-p2d/veri
for E in E2 G7; do
  S=$([ $E = E2 ] && echo $V/dkp2c-E2 || echo $V/v252/G7)
  for A in 1 2; do
    W=$V/pe-$E-$A; rm -rf "$W"; cp -r "$S" "$W"
    echo "=== $E ADIM=$A v2.5.2"; /root/destek-ortam/dk-p2d/kos.sh /root/destek-ortam/dk-p2d/v252 Europe/Istanbul $D/geri-al-v252.mjs SRC=$W ADIM=$A 2>&1 | grep -v "ExperimentalWarning\|trace-warnings"
    for KOD in YENI ESKI; do K=${!KOD}; echo "=== $E ADIM=$A $KOD"; /root/destek-ortam/dk-p2d/kos.sh $K Europe/Istanbul $D/ac2.mjs SRC=$W 2>&1 | grep -v "ExperimentalWarning\|trace-warnings"; done
  done
done
