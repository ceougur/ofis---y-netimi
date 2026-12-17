#!/bin/bash
# P345c kâhin adımı (ana koşu 2 sa sınırına takıldı; ders 55: ayrı)
tz=$1; Y=/root/destek-ortam/ana-yk/p345c; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p345c; S=$O/ozet-kahin.txt; t=$(echo $tz|tr / -)
export HUKUK_LICENSE_URL=http://127.0.0.1:9
(cd $Y && TZ=$tz npm run -s test:kahin-cari > $O/kahin-cari-$t.out 2>&1); echo "$(date -u +%H:%M:%S) kâhin cari $tz çıkış $? · $(grep -m1 'ÖZET' $O/kahin-cari-$t.out | cut -c1-200)" >> $S
(cd $Y && TZ=$tz npm run -s test:kahin-defter > $O/kahin-defter-$t.out 2>&1); echo "$(date -u +%H:%M:%S) kâhin defter $tz çıkış $? · $(grep -m1 'ÖZET' $O/kahin-defter-$t.out | cut -c1-200)" >> $S
