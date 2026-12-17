#!/bin/bash
# P345f ana oturum yeniden koşusu: taban (t253-p345e + yeni test) ve öneri A, iki TZ
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p345f/out; mkdir -p $O
for K in p345f p345f-a; do for TZN in UTC Europe/Istanbul; do
  cd /root/destek-ortam/ana-yk/$K || exit 1
  t=${TZN//\//-}
  TZ=$TZN HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 900 bash /root/destek-ortam/yuk-kilit.sh node --test --test-reporter=spec test/devir-p345e-matris-253.test.mjs > $O/$K-$t.txt 2>&1
  echo "$(date -u +%H:%M:%S) $K $t çıkış $? $(grep -E '^ℹ (tests|pass|fail|cancelled)' $O/$K-$t.txt | tr '\n' ' ')" >> $O/ozet.txt
done; done
