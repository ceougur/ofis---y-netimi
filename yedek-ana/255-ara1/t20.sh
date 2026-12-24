#!/bin/bash
cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
TZ=Europe/Istanbul ES=1 SURE=300 ONCELIK=3 bash kos.sh /root/destek-ortam/ana-yk/gunluk-255 t20 --test-name-pattern="G3" test/gunluk-255.test.mjs
echo BİTTİ
