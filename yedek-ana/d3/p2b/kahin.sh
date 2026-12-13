#!/bin/bash
# P2b tabanı (t253-p2b-taban = çalışma dalı + P2 + KB-2c): kâhin ↔ program karşılaştırması (defter kâhini + muhasebe sürücüsü), UTC ve İstanbul.
cd /root/destek-ortam/ana-yk/p2b-taban || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p2b
yaz(){ echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
for tz in UTC Europe/Istanbul; do
  k=${tz##*/}
  for s in kahin-defter surucu-muhasebe; do
    TZ=$tz KANIT_DIR=$O/kanit timeout 3000 node tools/kanit.mjs kos p2b-$s-$k -- npm run test:$s > $O/$s-$k.out 2>&1
    yaz "$s $tz çıkış $? · $(grep -m1 '\[kanit\]' $O/$s-$k.out | cut -c1-200)"
  done
done
