#!/bin/bash
# P345f yeniden koşu 1: komşular İST (3 parça) — t253-p345f
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p345f/ortak.sh
komsu; N=$(echo "$KOMSU" | wc -l); echo "komşu dosya sayısı: $N (ders 60 kümesi $(echo "$A"|wc -l))" >> $S
P1=$(echo "$KOMSU" | awk 'NR%3==1'); P2=$(echo "$KOMSU" | awk 'NR%3==2'); P3=$(echo "$KOMSU" | awk 'NR%3==0')
tst komsu1 $Y Europe/Istanbul $P1; tst komsu2 $Y Europe/Istanbul $P2; tst komsu3 $Y Europe/Istanbul $P3
echo "$(date -u +%H:%M:%S) KOS1 BİTTİ" >> $S
