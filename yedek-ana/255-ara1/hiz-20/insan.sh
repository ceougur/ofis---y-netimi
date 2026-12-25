#!/bin/bash
# İnsan temposu: 20 kişi, her işlemden sonra 20–40 sn; 3 pencere ayrıca hiç durmadan çalışır (gerçekten ağır taraf).
K=/root/destek-ortam/hiz-karsi; export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
for s in 255 254; do cd /root/destek-ortam/ana-yk/hiz-$s || exit 1; echo "== $s $(date -u +%H:%M:%S) $(cat /proc/loadavg)"
  timeout 1500 node --disable-warning=ExperimentalWarning tools/olcek-210.mjs --klasor $K/v100$([ $s = 255 ] && echo -255) --kullanici 20 --sure 300 --pencere 3 --bekleme 20000-40000 --json $K/insan-$s.json > $K/insan-$s.log 2>&1; echo "çıkış $?"; tail -1 $K/insan-$s.log | cut -c1-200
  grep -E " n=[0-9]+ p50" $K/insan-$s.log | cut -c1-130; done
