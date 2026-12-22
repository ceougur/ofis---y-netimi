#!/bin/bash
# kapi-kalan.sh <commit> <etiket> — komşular ayrıca yeşil görüldükten sonra kapının kalanı: tam npm test → kâhin.
B=/root/destek-ortam/ana-yedek/yedek-ana/254-dalga1/para; O=/root/destek-ortam/ana-yk/para254-tmp/kapi/$2/ozet-$2.txt
bash $B/para-kapi.sh "$1" "$2" tam > /dev/null; bash $B/para-kapi.sh "$1" "$2" kahin > /dev/null; tail -60 "$O"
