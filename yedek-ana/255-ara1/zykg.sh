#!/bin/bash
cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
Y=/root/destek-ortam/ana-yk
TZ=Europe/Istanbul ES=1 SURE=200 ONCELIK=2 bash kos.sh $Y/gunluk-255 zy2 test/zorunlu-yedek-255.test.mjs
TZ=Europe/Istanbul ES=1 SURE=200 ONCELIK=2 bash kos.sh $Y/go2-255 kg2 test/devir-karsiliksiz-255.test.mjs test/devir-d3-plan.test.mjs
echo BİTTİ
