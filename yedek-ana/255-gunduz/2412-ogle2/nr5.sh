#!/bin/bash
cd /root/destek-ortam/ana-yk/ek-tmp
(TZ=UTC ES=1 SURE=200 ONCELIK=1 bash kos.sh /root/destek-ortam/ana-yk/nr-255 nry5 test/bagli-fazla-tahsilat-255.test.mjs) & 
(TZ=UTC ES=1 SURE=200 ONCELIK=1 bash kos.sh /root/destek-ortam/ana-yk/aday-255 nry5eski test/bagli-fazla-tahsilat-255.test.mjs | grep "çıkış\|şüpheli kalan") &
(TZ=Europe/Istanbul ES=1 SURE=400 ONCELIK=2 bash kos.sh /root/destek-ortam/ana-yk/nr-255 nrstok test/devir-d4a6-stok-degeri.test.mjs) & wait; echo BİTTİ
