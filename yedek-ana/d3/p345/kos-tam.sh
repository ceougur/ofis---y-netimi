#!/bin/bash
# t253-p345 (d1e6a4dd3) tam npm test UTC (ders 41)
cd /root/destek-ortam/ana-yk/p34 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TZ=UTC
flock -n /root/destek-ortam/tam-npm-test.lock bash /root/destek-ortam/yuk-kilit.sh npm test > /root/destek-ortam/ana-yedek/yedek-ana/d3/p345/tam-UTC.out 2>&1
echo "$(date -u +%H:%M:%S) tam UTC çıkış $? · $(grep -E '^# (tests|pass|fail|cancelled|skipped|todo)' /root/destek-ortam/ana-yedek/yedek-ana/d3/p345/tam-UTC.out | tr '\n' ' ')" >> /root/destek-ortam/ana-yedek/yedek-ana/d3/p345/ozet.txt
