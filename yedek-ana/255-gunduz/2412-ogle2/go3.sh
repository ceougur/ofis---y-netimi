#!/bin/bash
cd /root/destek-ortam/ana-yk/ek-tmp
(TZ=UTC ES=2 SURE=280 ONCELIK=3 bash kos.sh go3eski go3-eski test/gider-formu-255.test.mjs test/gider-odemesi-toplu-255.test.mjs) &
(DIL=C.UTF-8 ONCELIK=2 bash e2e1.sh go2k go3-e1 senaryo-gider-odemesi-255) & wait; echo BİTTİ
