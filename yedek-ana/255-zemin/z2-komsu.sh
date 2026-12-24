#!/bin/bash
# Z2'nin komşuları (kendi ağacı zemin-255): Devri Yenile, Devri Geri Al, arşiv göçü, iletiler, kaynak tarayıcıları.
Z=/root/destek-ortam/ana-yk/zemin-255; T=/root/destek-ortam/ana-yk/ek-tmp
cd $Z || exit 1
export ONCELIK=${ONCELIK:-3} YER_BEKLE=7000 SURE=${SURE:-900} ES=${ES:-2}
for p in 1 2 3; do bash $T/kos.sh $Z z2-komsu-$p $(grep "^$p " $T/z2-komsu.txt | cut -d' ' -f2) 2>&1 | head -6; done
