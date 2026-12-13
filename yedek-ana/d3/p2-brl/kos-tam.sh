#!/bin/bash
# P2 ailesi birleşim adayı (ana-yk/p2-brl): ders 41 — BİR tam npm test (UTC), kanıt aracıyla; tam-npm-test kilidi
B=/root/destek-ortam/ana-yk/p2-brl; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p2-brl
cd $B || exit 1
exec flock -n /root/destek-ortam/tam-npm-test.lock bash /root/destek-ortam/yuk-kilit.sh env TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/p2-brl-tmp KANIT_DIR=$O/kanit node tools/kanit.mjs kos p2-brl-tam-UTC -- npm test
