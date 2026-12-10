#!/bin/bash
# birleşik ağaçta etkileşen testler, iki TZ, kanit kos ile
cd /root/destek-ortam/g1/birlesik || exit 1
export TMPDIR=/root/destek-ortam/g1/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/g1/kanit
for Z in UTC Europe/Istanbul; do
  F=$(echo "$Z" | tr / -)
  TZ="$Z" bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos "g1-birlesik-$F" -- node --test --test-concurrency=1 test/kta2-g1-252.test.mjs test/devir-d4a13-o1.test.mjs test/devir-ktapos2.test.mjs test/devir-ktapos2-goc.test.mjs
  echo "birlesik $Z çıkış $?"
done
