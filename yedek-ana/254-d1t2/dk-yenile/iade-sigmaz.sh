#!/bin/bash
# iade-sigmaz.sh <etiket> — iade-sigmaz.mjs: yeni = d1t2-254, eski = birlesik-254 (D2 öncesi); ikisi arka arkaya, her tür kendi sürecinde
E=$1; cd /root/destek-ortam/254-hazirlik/dalga2 || exit 1
for x in "yeni /root/destek-ortam/ana-yk/d1t2-254" "eski /root/destek-ortam/ana-yk/birlesik-254"; do set -- $x; for t in ${TURLER:-taksitli acik borcKarti}; do TUR=$t KOK=$2 CIKTI=iade-sigmaz-$E-$1-$t.out SURE=300 YER_BEKLE=3000 ONCELIK=3 bash kos.sh yenile iade-sigmaz.mjs > /dev/null 2>&1 & done; wait; done
for y in yeni eski; do for t in ${TURLER:-taksitli acik borcKarti}; do echo "##### $y $t"; cut -c1-520 yenile/iade-sigmaz-$E-$y-$t.out; done; done
