#!/bin/bash
# 2.5.3 — CI #1178'de (72e090251) d5t3-001-252 kırmızısından sonra ATLANAN 59 e2e adımı, aynı commit'te yerelde (ders 37 / 38). Her adım ayrı; düşen adım zinciri durdurmaz.
cd /root/destek-ortam/ana-yk/hiz-p2/kod-taban || exit 1
[ "$(git rev-parse --short=9 HEAD)" = 72e090251 ] || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/e2e-kalan/tmp KANIT_DIR=/root/destek-ortam/ana-yk/e2e-kalan/kanit
mkdir -p "$TMPDIR" "$KANIT_DIR"
O=/root/destek-ortam/ana-yk/e2e-kalan/ozet.txt; : > $O
while read -r k; do [ -z "$k" ] && continue
  ad=$(echo "$k" | awk '{print $4}')
  s=$(date +%s)
  bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1500 $k > /root/destek-ortam/ana-yk/e2e-kalan/$ad.out 2>&1; c=$?
  echo "$(date -u +%H:%M:%S) $ad çıkış $c $(( $(date +%s) - s )) sn · $(grep '^\[kanit\] '"$ad"':' /root/destek-ortam/ana-yk/e2e-kalan/$ad.out | tail -1 | cut -c1-160)" >> $O
done < /root/destek-ortam/ana-yk/e2e-kalan/liste.txt
echo "BİTTİ $(date -u +%H:%M:%S)" >> $O
