#!/bin/bash
# P1 ailesi kapısı (P1 + P1b2 + P1c + P1d) — t253-p1d-b (ana-yk/p1d): ders 41 BİR tam npm test (UTC), kanıt aracıyla; tam-npm-test kilidi
B=/root/destek-ortam/ana-yk/p1d; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1-kapi
cd $B || exit 1
exec flock -n /root/destek-ortam/tam-npm-test.lock bash /root/destek-ortam/yuk-kilit.sh env TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/p1d-tmp KANIT_DIR=$O/kanit node tools/kanit.mjs kos p1-kapi-tam-UTC -- npm test
