#!/bin/bash
# Y-1d yeniden üretimi (ana oturum): G1 / G2 / G3 / G7 (v2.5.2 ile devredilmiş; dk-p2d verisinin KOPYASI) × yeni t253-p2e / eski t253-p2c × iki TZ
Y=/root/destek-ortam/ana-yedek/yedek-ana/d3/y1d-yu; V=/root/destek-ortam/ana-yk/y1d-veri
cd $Y || exit 1; mkdir -p /root/destek-ortam/ana-yk/y1d-tmp
for TZ in UTC Europe/Istanbul; do for E in G1 G2 G3 G7; do for KOD in yeni eski; do
  [ $KOD = yeni ] && K=/root/destek-ortam/ana-yk/p2d-yk || K=/root/destek-ortam/ana-yk/p2e-eski-p2c
  for B in y1d y1d-s2; do
    echo "=== TZ=$TZ $E $KOD $B"
    TMPDIR=/root/destek-ortam/ana-yk/y1d-tmp TZ=$TZ SRC=$V/$E KOK=$K HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_PATH=/home/user/ofis---y-netimi/node_modules timeout 600 node $B.mjs 2>&1 | grep -v "ExperimentalWarning\|trace-warnings\|^\s*$" | cut -c1-420; echo "çıkış ${PIPESTATUS[0]}"
  done
done; done; done
