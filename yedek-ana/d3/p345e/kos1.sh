#!/bin/bash
# P345e yeniden koşu 1: dk-p345d senaryoları (6, 8, 10, 12a/12c) yeni / eski iki TZ, komşular İST (3 parça)
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p345e/ortak.sh
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/dkp345d-yu; V=/root/destek-ortam/ana-yk/v252; mkdir -p $O/dk
for z in UTC Europe/Istanbul; do zz=${z//\//-}
  for s in 6 8 10; do for v in yeni eski; do R=$Y; [ $v = eski ] && R=$E
    (cd $D && ROOT=$R TZ=$z timeout -k 5 600 node $D/senaryo-$s.mjs > $O/dk/s$s-$v-$zz.json 2> $O/dk/s$s-$v-$zz.err); echo "$(date -u +%H:%M:%S) dk-p345d s$s $v $zz çıkış $?" >> $S; done; done
  (cd $D && ROOT=$V TZ=$z timeout -k 5 600 node $D/senaryo-12a.mjs > $O/dk/s12a-$zz.json 2> $O/dk/s12a-$zz.err); echo "$(date -u +%H:%M:%S) dk-p345d s12a $zz çıkış $?" >> $S
  for v in yeni eski; do R=$Y; [ $v = eski ] && R=$E
    (cd $D && ROOT=$R KAYNAK=$O/dk/s12a-$zz.json TZ=$z timeout -k 5 600 node $D/senaryo-12c.mjs > $O/dk/s12c-$v-$zz.json 2> $O/dk/s12c-$v-$zz.err); echo "$(date -u +%H:%M:%S) dk-p345d s12c $v $zz çıkış $?" >> $S; done
done
komsu; N=$(echo "$KOMSU" | wc -l); echo "komşu dosya sayısı: $N (ders 60 kümesi $(echo "$A"|wc -l))" >> $S
P1=$(echo "$KOMSU" | awk 'NR%3==1'); P2=$(echo "$KOMSU" | awk 'NR%3==2'); P3=$(echo "$KOMSU" | awk 'NR%3==0')
tst komsu1 $Y Europe/Istanbul $P1; tst komsu2 $Y Europe/Istanbul $P2; tst komsu3 $Y Europe/Istanbul $P3
echo "$(date -u +%H:%M:%S) KOS1 BİTTİ" >> $S
