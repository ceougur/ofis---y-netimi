#!/bin/bash
cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
TZ=Europe/Istanbul ES=1 SURE=400 ONCELIK=3 bash kos.sh /root/destek-ortam/ana-yk/gunluk-255 zy1 test/zorunlu-yedek-255.test.mjs test/devir-d4b1-sinif.test.mjs test/devir-d3-ileti-tum.test.mjs test/son-mm1-ileti.test.mjs test/devir-d5t2-saf.test.mjs test/devir-d4c3-g.test.mjs
echo BİTTİ
