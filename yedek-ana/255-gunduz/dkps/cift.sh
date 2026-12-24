#!/bin/bash
D=/root/destek-ortam/ana-yk/ek-tmp/dkps
ONCELIK=3 YER_BEKLE=3000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 bash $D/kos-hepsi.sh 1 2 3 4 e1 > $D/s1.txt 2>&1 &
ONCELIK=3 YER_BEKLE=3000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 bash $D/kos-hepsi.sh 5 6 7 8 F1 > $D/s2.txt 2>&1 &
wait; cat $D/s1.txt $D/s2.txt
