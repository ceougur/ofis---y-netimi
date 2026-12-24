#!/bin/bash
A=/root/destek-ortam/ana-yk/para1-255; K=/root/destek-ortam/ana-yk/ek-tmp/p1dene; cd /root/destek-ortam/ana-yk/ek-tmp
(bash $K/kos2.sh $A > $K/ikinci.txt) & (TZ=UTC ES=1 ONCELIK=1 SURE=300 bash kos.sh $A goz3 test/devir-goz-255.test.mjs > $K/goz3.ozet) & wait
cat $K/ikinci.txt $K/goz3.ozet
