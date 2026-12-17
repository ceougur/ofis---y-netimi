#!/bin/bash
# t253-p345f tam npm test (UTC) — çıkış kodu ayrı değişkende (ders 2; kos1/kos2'deki "çıkış $?" date komutundan sonra okunuyordu, geçersiz)
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p345f/ortak.sh
cd $Y && TZ=UTC flock -n /root/destek-ortam/tam-npm-test.lock bash /root/destek-ortam/yuk-kilit.sh npm test > $O/tam-npm-test-UTC.out 2>&1; r=$?
echo "$(date -u +%H:%M:%S) tam npm test UTC çıkış $r · $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $O/tam-npm-test-UTC.out | tr '\n' ' ')" >> $S
