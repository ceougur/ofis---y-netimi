#!/bin/bash
# 2.5.3 KB-1 eski kâhin kırmızısı — SENARYO BAŞINA ayrı süreç (ilk koşuda tek süreç k41-02'nin yeni dil adımında (kart_tahsilat {fatura}) KeyError ile çöktü, kalanlar
# değerlendirilmedi). 20 senaryo (12 değişen + 8 yeni) × iki TZ; eski kâhin = t253-taban kopyası; çöken senaryonun nedeni (son satır) yazılır — ders 38.
K=/root/destek-ortam/ana-yk/kb1; E=/root/destek-ortam/ana-yk/p0-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1; A=$K/docs/kanit/2026-12-12/kb1-arac
LISTE=$(cd $K && git diff --name-only t253-taban HEAD -- test/bagimsiz/cari/senaryolar | sort)
[ "$(echo "$LISTE" | wc -l)" = "20" ] || { echo "senaryo sayısı 20 değil" >> $O/ozet-eski.txt; exit 1; }
for tz in UTC Europe/Istanbul; do t=${tz##*/}; : > $O/eski-tek-$t.txt
  for f in $LISTE; do
    out=$(cd $E/test/bagimsiz/cari && TZ=$tz timeout 300 python3 -I -B $A/tek.py $K/$f 2>&1); c=$?
    if [ $c -eq 0 ]; then echo "$out" >> $O/eski-tek-$t.txt
    else echo "$(basename $f) ÇÖKTÜ çıkış $c — $(echo "$out" | tail -1)" >> $O/eski-tek-$t.txt; fi
  done
  echo "$(date -u +%H:%M:%S) $t: KIRMIZI $(grep -c 'KIRMIZI' $O/eski-tek-$t.txt), yeşil $(grep -c ' yeşil' $O/eski-tek-$t.txt), ÇÖKTÜ $(grep -c 'ÇÖKTÜ' $O/eski-tek-$t.txt)" >> $O/ozet-eski.txt
done
