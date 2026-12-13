#!/bin/bash
# dk-p345 BULGU 1 (s2) ve BULGU 2 (s4) ana oturum yeniden üretimi: yeni t253-p345 / eski t253-p2-brl, iki TZ
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/dkp345-yu
export HUKUK_LICENSE_URL=http://127.0.0.1:9
for k in p34 p34-eski; do for tz in UTC Europe/Istanbul; do for s in s2-p4a-taksit s4-p3b-nakit; do
  cd /root/destek-ortam/ana-yk/$k || exit 1
  ROOT=/root/destek-ortam/ana-yk/$k TZ=$tz timeout 900 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning $O/$s.mjs > $O/$s-$k-${tz//\//-}.out 2>&1
  echo "$s $k $tz çıkış $?"
done; done; done
