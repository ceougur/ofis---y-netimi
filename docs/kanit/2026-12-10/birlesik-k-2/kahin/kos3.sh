#!/bin/bash
# Birleşik tur K — kâhin cari: yeni İstanbul, taban UTC, taban İstanbul (sırayla; her biri ≤ 2700 sn).
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a410c1a592262eeaa
E=/root/destek-ortam/birlesik-k/eski
K=/root/destek-ortam/birlesik-k/kahin
for x in "yeni $W Europe/Istanbul eur" "eski $E UTC utc" "eski $E Europe/Istanbul eur"; do
  set -- $x
  mkdir -p $K/$1-cari-$4
  bas=$(date +%s)
  timeout -k 5 2700 bash /root/destek-ortam/birlesik-k/kos.sh $2 birlesik-k-kahin-cari-$1-$4 $3 node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --cikti $K/$1-cari-$4 > $K/$1-cari-$4.out 2>&1
  echo "$1 $3 çıkış $? süre $(( $(date +%s) - bas )) sn :: $(grep '^\[kanit\] birlesik' $K/$1-cari-$4.out | cut -c1-170)"
done
