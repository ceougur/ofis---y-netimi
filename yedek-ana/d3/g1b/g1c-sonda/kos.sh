#!/bin/bash
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1b/g1c-sonda
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
for ad in g1b g1c; do R=/root/destek-ortam/ana-yk/$ad
  ( cd $R && TZ=Europe/Istanbul DEPO=$R CIKTI=$D/goruntu-$ad timeout -k 5 600 node --disable-warning=ExperimentalWarning $D/sonda.mjs ) > $D/sonda-$ad.json 2> $D/sonda-$ad.err; echo "$ad çıkış $?"
done
