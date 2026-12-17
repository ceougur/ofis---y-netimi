#!/bin/bash
# P345d yeniden koşu 1: yeni / eski test iki TZ, dk betikleri, komşular İST (3 parça)
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p345d/ortak.sh
for tz in UTC Europe/Istanbul; do t=$(echo $tz|tr / -)
  tst yeni $Y $tz $DEG; tst eski $E $tz $DEG
  for k in yeni:$Y eski:$E; do
    (cd $DK1 && ROOT=${k#*:} TZ=$tz node $DK1/p1-taksit-kenar.mjs > $O/dkb-${k%%:*}-$t.txt 2>&1); echo "$(date -u +%H:%M:%S) dk-p345b betiği ${k%%:*} $tz çıkış $?" >> $S
    for s in 1 2 3 4 5; do [ -f $DK2/senaryo-$s.mjs ] || continue
      (cd $DK2 && ROOT=${k#*:} TZ=$tz node $DK2/senaryo-$s.mjs > $O/s$s-${k%%:*}-$t.json 2>$O/s$s-${k%%:*}-$t.err); echo "$(date -u +%H:%M:%S) dk-p345c senaryo-$s ${k%%:*} $tz çıkış $?" >> $S; done
  done
done
komsu; N=$(echo "$KOMSU" | wc -l); echo "komşu dosya sayısı: $N (ders 60 kümesi $(echo "$A"|wc -l))" >> $S
P1=$(echo "$KOMSU" | awk 'NR%3==1'); P2=$(echo "$KOMSU" | awk 'NR%3==2'); P3=$(echo "$KOMSU" | awk 'NR%3==0')
tst komsu1 $Y Europe/Istanbul $P1; tst komsu2 $Y Europe/Istanbul $P2; tst komsu3 $Y Europe/Istanbul $P3
echo "$(date -u +%H:%M:%S) KOS1 BİTTİ" >> $S
