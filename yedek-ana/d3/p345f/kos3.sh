#!/bin/bash
# cari-vade-245 kırmızısının yeniden üretimi: yeni (Y) ve eski (E = t253-p345e) İST, sırayla
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p345f/ortak.sh
for k in Y E; do d=${!k}
  (cd $d && LANG=tr_TR.UTF-8 TZ=Europe/Istanbul timeout 1200 node --disable-warning=ExperimentalWarning test/e2e/senaryo-cari-vade-245.mjs > $O/e2e-vade245-tekrar-$k.out 2>&1); echo "$(date -u +%H:%M:%S) e2e vade245 tekrar $k çıkış $? · $(tail -1 $O/e2e-vade245-tekrar-$k.out)" >> $S
done
