#!/bin/bash
# Yalnız kart yolu, 4 tur, ters ABBA (yeni-eski-eski-yeni); her adım taze kopya, flock -x.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
H=$S/ana-a611/hiz
export HUKUK_LICENSE_URL=http://127.0.0.1:9
i=0
for ROOT in /dev/shm/ana-a611 /home/user/ofis---y-netimi /home/user/ofis---y-netimi /dev/shm/ana-a611; do
  i=$((i+1)); ad=$([ "$ROOT" = /dev/shm/ana-a611 ] && echo yeni || echo eski); OUT=$H/kart2-$i-$ad.txt
  flock -x -w 3600 $S/olcum.lock bash -c "
    cd $S/ana-kabul/betik || exit 1
    rm -rf $S/ana-kabul/kopya && cp -a $S/ana-kabul/temiz-100k $S/ana-kabul/kopya || exit 1
    sync
    echo \"KART2 · kod $ROOT (\$(git -C $ROOT rev-parse --short HEAD)) · başta \$(cat /proc/loadavg) · \$(date -u +%H:%M:%S)\" > $OUT
    timeout 1200 node --disable-warning=ExperimentalWarning olc-kart.mjs $ROOT $S/ana-kabul/kopya 4 >> $OUT 2>&1; echo \"çıkış \$? · sonda \$(cat /proc/loadavg)\" >> $OUT
    rm -rf $S/ana-kabul/kopya
  "
  echo "bitti $ad $(date -u +%H:%M:%S)"
done
