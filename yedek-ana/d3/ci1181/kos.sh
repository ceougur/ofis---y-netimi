#!/bin/bash
# CI #1181 e2e senaryo-224 kırmızısının yeniden üretimi (ders 38): yeni (t253-p345f = c030d13 kodu), P2 ailesi tabanı (t253-p2-brl), eski (dce6dcef8)
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/ci1181
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/tmp/claude-0/s/464153500745/scratchpad/tmp-ci1181
unset LANG LC_ALL LANGUAGE
mkdir -p $TMPDIR
for p in yeni:/root/destek-ortam/ana-yk/p345f-a p2brl:/root/destek-ortam/ana-yk/hiz-p345/kod-taban eski:/root/destek-ortam/ana-yk/ci1181-eski; do
  ad=${p%%:*}; d=${p#*:}
  (cd $d && TZ=UTC timeout 900 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/e2e/senaryo-224.mjs > $O/s224-$ad.out 2>&1); r=$?
  echo "$(date -u +%H:%M:%S) $ad çıkış $r · $(grep -c '✓' $O/s224-$ad.out) ✓ · $(grep -c '✗' $O/s224-$ad.out) ✗" >> $O/ozet.txt
done
