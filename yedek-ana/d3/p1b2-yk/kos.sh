#!/bin/bash
# P1b2 (t253-p1b2 = 86df2821a) ana oturum yeniden koşusu: yeni + değişen testler iki TZ; eski kodda (t253-p1b-taban2) aynı testler UTC (kırmızı nedeni okunur)
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1b2-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/tmp/claude-0/s/464153500745/scratchpad/tmp-p1b2yk
T="test/p1b-iade-taksit-253.test.mjs test/kf-guncel-kilit-253.test.mjs test/devir-p345e-matris-253.test.mjs"
cd /root/destek-ortam/ana-yk/p1b2-yk || exit 1
for tz in UTC Europe/Istanbul; do ad=$(echo $tz | tr '/' '-')
  TZ=$tz timeout 2400 bash /root/destek-ortam/yuk-kilit.sh node --test --test-concurrency=2 $T > $O/yeni-$ad.out 2>&1; echo "çıkış $?" >> $O/yeni-$ad.out
  echo "$(date -u +%H:%M) yeni $ad: $(grep -E '^# (tests|pass|fail|cancelled|skipped)' $O/yeni-$ad.out | tr '\n' ' ')" >> $O/ozet.txt
done
cd /root/destek-ortam/ana-yk/p1b2-eski || exit 1
TZ=UTC timeout 2400 bash /root/destek-ortam/yuk-kilit.sh node --test --test-concurrency=2 $T > $O/eski-UTC.out 2>&1; echo "çıkış $?" >> $O/eski-UTC.out
echo "$(date -u +%H:%M) eski UTC: $(grep -E '^# (tests|pass|fail|cancelled|skipped)' $O/eski-UTC.out | tr '\n' ' ')" >> $O/ozet.txt
