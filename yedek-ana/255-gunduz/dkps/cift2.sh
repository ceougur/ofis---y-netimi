#!/bin/bash
D=/root/destek-ortam/ana-yk/ek-tmp/dkps
ONCELIK=2 YER_BEKLE=3000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 bash $D/kos-hepsi.sh 3 1 4 > $D/s1.txt 2>&1 &
ONCELIK=2 YER_BEKLE=3000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 bash $D/kos-hepsi.sh 6 2 8 > $D/s2.txt 2>&1 &
wait; cd $D && NODE_NO_WARNINGS=1 node fark2.mjs 1 2 3 4 5 6 7 8
