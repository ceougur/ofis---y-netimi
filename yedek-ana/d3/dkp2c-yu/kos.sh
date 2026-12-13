#!/bin/bash
# dk-p2c Y-1c yeniden üretimi (ana oturum): uret-c.mjs KIP C0/C1/C2 × yeni (t253-p2c) / eski (t253-p2b) × UTC / Istanbul
Y=/root/destek-ortam/ana-yk/dkp2c-yu
cd $Y || exit 1
for TZ in UTC Europe/Istanbul; do for KIP in C0 C1 C2; do for KOD in yeni eski; do
  [ $KOD = yeni ] && K=/root/destek-ortam/ana-yk/p2c-yk || K=$Y/kod-p2b
  echo "=== TZ=$TZ KIP=$KIP KOD=$KOD"
  TZ=$TZ KIP=$KIP KOK=$K HUKUK_LICENSE_URL=http://127.0.0.1:9 node uret-c.mjs 2>&1 | grep -v "^\s*$" | cut -c1-400; echo "çıkış ${PIPESTATUS[0]}"
done; done; done
