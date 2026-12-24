#!/bin/bash
cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
TZ=Europe/Istanbul ES=1 SURE=400 ONCELIK=3 bash kos.sh /root/destek-ortam/ana-yk/go2-255 kg1 test/devir-karsiliksiz-255.test.mjs test/devir-d3-ileti-tum.test.mjs
echo BİTTİ
