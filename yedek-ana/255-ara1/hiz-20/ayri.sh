#!/bin/bash
# 20 AYRI BİLGİSAYAR: ekran çizimi ölçüm makinesinde yapılmaz (--pencere 0), yalnız 20 kişinin istekleri ana makineye gider. Son koşu: tek kişi (kuyruksuz süre).
K=/root/destek-ortam/hiz-karsi; export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
while read -r s kisi ara sure ad; do cd /root/destek-ortam/ana-yk/hiz-$s || exit 1; echo "== $ad $s kişi=$kisi ara=$ara $(date -u +%H:%M:%S) $(cat /proc/loadavg)"
  timeout 1500 node --disable-warning=ExperimentalWarning tools/olcek-210.mjs --klasor $K/v100$([ $s = 255 ] && echo -255) --kullanici $kisi --sure $sure --pencere 0 --bekleme $ara --json $K/ayri-$ad-$s.json > $K/ayri-$ad-$s.log 2>&1 < /dev/null; echo "çıkış $?"; tail -1 $K/ayri-$ad-$s.log | cut -c1-200
  grep -E " n=[0-9]+ p50" $K/ayri-$ad-$s.log | cut -c1-130; done <<'L'
255 20 20000-40000 300 insan
254 20 20000-40000 300 insan
255 20 10000-20000 240 orta
255 1 500-1500 120 tek
L
