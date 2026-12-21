#!/bin/bash
# G1c: uçtan uca kart testi (yeni sunucu D adımlarıyla) — G1c kodu iki TZ + G1b kodu (eski kod kırmızısı, DEPO ile) İstanbul.
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1c/e2e
Y=/root/destek-ortam/ana-yk/g1c
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
mkdir -p $D
for kos in "g1c Europe/Istanbul" "g1c UTC" "g1b Europe/Istanbul"; do
  set -- $kos; ad=$1; tz=$2; R=/root/destek-ortam/ana-yk/$ad; et=$ad-$(echo $tz | tr '/' '-')
  TZ=$tz DEPO=$R CIKTI=$D/goruntu-$et timeout -k 5 900 node --disable-warning=ExperimentalWarning $Y/test/e2e/senaryo-g1-kart-253.mjs > $D/kart-$et.out 2>&1
  echo "$et çıkış $? · $(grep -a 'SONUÇ:' $D/kart-$et.out | tail -1)"
done
