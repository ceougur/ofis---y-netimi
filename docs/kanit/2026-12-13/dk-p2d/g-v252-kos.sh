#!/bin/bash
# dk-p2d (c)(d): G kiplerini v2.5.2'nin (t253-taban) GERÇEK koduyla üretir → /root/destek-ortam/dk-p2d/veri/v252/<KIP>
D=$(cd "$(dirname "$0")" && pwd)
mkdir -p /root/destek-ortam/dk-p2d/veri/v252
for KIP in ${KIPLER:-G1 G1b G2 G3 G4 G5 G6}; do
  echo "=== $KIP v2.5.2"; /root/destek-ortam/dk-p2d/kos.sh /root/destek-ortam/dk-p2d/v252 Europe/Istanbul $D/uret-g.mjs KIP=$KIP V252=1 OUT=/root/destek-ortam/dk-p2d/veri/v252 2>&1 | grep -v "ExperimentalWarning\|trace-warnings"
done
