#!/bin/bash
# para-1 düzeltme turunun son koşusu: rastgele ikiz (tohum 1–8, iki parça), sonra bağımsız gözün üreteci (anlık kopyada)
A=/root/destek-ortam/ana-yk/para1-255; cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
export TZ=UTC ES=1 ONCELIK=2 YER_BEKLE=7000
IKIZ_TOHUM=1,2,3,4 SURE=1700 bash kos.sh $A p40a test/devir-gecmis-rastgele-255.test.mjs &
IKIZ_TOHUM=5,6,7,8 SURE=1700 bash kos.sh $A p40b test/devir-gecmis-rastgele-255.test.mjs & wait
bash dkps/cift2.sh | tail -22 | cut -c1-900
