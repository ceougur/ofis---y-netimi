#!/bin/bash
# dk-para-sira'nın kendi üreteci, DÜZELTİLMİŞ kodda: yeni ikiz ↔ yeni devirli (eski kodun yanıtı ajanın klasöründen)
cd /root/destek-ortam/ana-yk/ek-tmp/dkps || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$PWD/tmp AGAC=/root/destek-ortam/ana-yk/ek-tmp/p1yeni YENI=/root/destek-ortam/ana-yk/ek-tmp/p1yeni
for ad in "$@"; do
  for t in ni nd; do d=0; [ $t = nd ] && d=1; rm -f r-$ad-$t.json; node taraf.mjs g-$ad.json $d r-$ad-$t.json 2>&1 | grep -vi "warning\|trace-w" | tail -3; done
  for t in oi od; do [ -f /root/destek-ortam/dk-para-sira/b/r-$ad-$t.json ] && cp /root/destek-ortam/dk-para-sira/b/r-$ad-$t.json .; done
  echo "### $ad"; node kars.mjs $ad 2>&1 | grep -vi "warning\|trace-w"
done
