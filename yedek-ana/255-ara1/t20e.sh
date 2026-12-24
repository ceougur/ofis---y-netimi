#!/bin/bash
cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
N=/root/destek-ortam/ana-yk/nr-255; cp /root/destek-ortam/ana-yk/gunluk-255/test/gunluk-255.test.mjs $N/test/gunluk-255-g36.test.mjs
TZ=UTC ES=1 SURE=200 ONCELIK=3 bash kos.sh $N t20-eski --test-name-pattern="G3-6" test/gunluk-255-g36.test.mjs
rm -f $N/test/gunluk-255-g36.test.mjs; grep -A14 "AssertionError" t20-eski.txt | head -18
echo BİTTİ
