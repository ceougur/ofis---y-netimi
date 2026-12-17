#!/bin/bash
# P345e yeniden koşu 2: kâhin iki TZ, ders 60 kümesi UTC, e2e İST
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p345e/ortak.sh
for tz in UTC Europe/Istanbul; do t=$(echo $tz|tr / -)
  (cd $Y && TZ=$tz npm run -s test:kahin-cari > $O/kahin-cari-$t.out 2>&1); echo "$(date -u +%H:%M:%S) kâhin cari $tz çıkış $? · $(grep -m1 'ÖZET' $O/kahin-cari-$t.out | cut -c1-160)" >> $S
  (cd $Y && TZ=$tz npm run -s test:kahin-defter > $O/kahin-defter-$t.out 2>&1); echo "$(date -u +%H:%M:%S) kâhin defter $tz çıkış $? · $(grep -m1 'ÖZET' $O/kahin-defter-$t.out | cut -c1-160)" >> $S
done
komsu; tst komsuA $Y UTC $A
for f in senaryo-supheli-230 senaryo-cari-243 senaryo-cari-vade-245 senaryo-d5-devir-252 senaryo-d5-devirsiz-dom-252 senaryo-d5-v251-devir-252 senaryo-d5t2-devirsiz senaryo-d5t2-v251 senaryo-d5t2-yenile senaryo-d5t3-001 senaryo-d5t3-b5 senaryo-d5t3-bekleme senaryo-d5t3-v251 senaryo-kta-x-pos-devir-252 senaryo-kta2-ileti-252 senaryo-ktaiade-iade-devir-252 senaryo-ktapos-devir-252 senaryo-p3a-devir-253; do
  (cd $Y && ESKI=$E D5_V251=/root/destek-ortam/ana-yk/v251-kok LANG=tr_TR.UTF-8 TZ=Europe/Istanbul timeout 1200 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > $O/e2e-$f.out 2>&1); echo "$(date -u +%H:%M:%S) e2e $f IST çıkış $? · $(tail -2 $O/e2e-$f.out | tr '\n' ' ' | cut -c1-160)" >> $S
done
echo "$(date -u +%H:%M:%S) KOS2 BİTTİ" >> $S
