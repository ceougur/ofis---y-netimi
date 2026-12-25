#!/bin/bash
# İki sürüm aynı veriyle, sırayla ve ters sırayla: 254 255 255 254. Araç her düzeyde veriyi kendisi kopyalar.
K=/root/destek-ortam/hiz-karsi; export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
i=0
for s in 254 255 255 254; do i=$((i+1)); cd /root/destek-ortam/ana-yk/hiz-$s || exit 1
  echo "== $i $s $(date -u +%H:%M:%S) $(cat /proc/loadavg)"
  timeout 1500 node --disable-warning=ExperimentalWarning tools/olcek-210.mjs --klasor $K/${1:-v100}$([ $s = 255 ] && echo -255) --kullanici ${2:-20} --sure ${3:-150} --pencere ${4:-3} --json $K/sonuc-$i-$s.json > $K/yuk-$i-$s.log 2>&1; echo "çıkış $? $(date -u +%H:%M:%S)"
  tail -1 $K/yuk-$i-$s.log | cut -c1-300
done
