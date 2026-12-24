#!/bin/bash
# Kullanıcı 05:03 UTC'de ajanları durdurttu ("sadece testler sürsün"): durdurma ajanların kendi test koşularını da düşürdü; aynı koşular buradan sürer, çıktılar ajanların beklediği yerde.
O=/root/destek-ortam/ana-yk/ek-tmp/duraklama
( bash /root/destek-ortam/para-1/sira.sh /root/destek-ortam/para-1/l4.txt > $O/para-1-l4.txt 2>&1; C=$?; echo "ÇIKIŞ $C $(date -u +%T)" >> $O/para-1-l4.txt ) &
( bash /root/destek-ortam/dk-gunluk-para/kos.sh yeni p4.mjs p4-yeni.txt; bash /root/destek-ortam/dk-gunluk-para/kos.sh eski p4.mjs p4-eski.txt; echo "p4 bitti $(date -u +%T)" > $O/dk-gunluk-para.txt ) &
(
  D=/root/destek-ortam/dk-gunluk-ekran
  bash $D/kos.sh e10.mjs 200 > $D/g/e10-yeni.log 2>&1
  cd $D/mutant && HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$D/tmp ONCELIK=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 290 node test/e2e/senaryo-gunluk-255.mjs G1 G5 G9 > $D/g/mutant-senaryo.log 2>&1
  C=$?; echo "ÇIKIŞ $C" >> $D/g/mutant-senaryo.log; echo "e10 + mutant bitti $(date -u +%T)" > $O/dk-gunluk-ekran.txt
) &
wait
for f in $O/para-1-l4.txt $O/dk-gunluk-para.txt $O/dk-gunluk-ekran.txt; do echo "## $f"; tail -n 4 $f | cut -c1-200; done
