#!/bin/bash
O=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit4a
for p in D E1 E2 E3; do for tz in UTC Europe/Istanbul; do
  s=$(date +%s); bash $O/komsu.sh $p $tz 1800 > /dev/null 2>&1; echo "$p $tz rc=$? $(( $(date +%s) - s )) sn" >> $O/zincir3.log
done; done
echo BİTTİ >> $O/zincir3.log
