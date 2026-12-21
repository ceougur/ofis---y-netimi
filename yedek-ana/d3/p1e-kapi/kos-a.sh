#!/bin/bash
# P1e birleşim adayı TAM npm test (UTC; DÖNGÜ FRENİ (1), ders 41) — çıkış kodu ayrı değişkende (ders 2)
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p1e-kapi/ortak.sh
echo "$(date -u +%H:%M:%S) TAM BAŞLA $(git -C $S rev-parse --short=9 HEAD) · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $Z
cd $S && TZ=UTC KANIT_DIR=$O/kanit flock -n /root/destek-ortam/tam-npm-test.lock bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p1e-b-tam-UTC -- npm test > $O/tam-npm-test-UTC.txt 2>&1; r=$?
echo "$(date -u +%H:%M:%S) tam npm test UTC çıkış $r · $(grep '\[kanit\] p1e-b-tam-UTC:' $O/tam-npm-test-UTC.txt | tail -1 | cut -c1-260)" >> $Z
