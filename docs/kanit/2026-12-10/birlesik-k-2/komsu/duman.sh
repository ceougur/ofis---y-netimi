#!/bin/bash
# Birleşik tur K — kısa duman (ayrı parçalar): mutabakat 500 × 2, güvenilirlik 500 × 2. Kullanım: duman.sh <TZ>
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a410c1a592262eeaa
Z=$1
n=$(echo "$Z" | cut -c1-3 | tr 'A-Z' 'a-z')
O=/root/destek-ortam/birlesik-k/komsu-out
for x in "mutabakat test/mutabakat/kos.mjs" "guvenilirlik test/guvenilirlik/kos.mjs"; do
  set -- $x
  bas=$(date +%s)
  timeout -k 5 1200 bash /root/destek-ortam/birlesik-k/kos.sh "$W" "birlesik-k-duman-$1-$n" "$Z" node $2 --islem 500 --tohumlar 2 > "$O/duman-$1-$n.out" 2>&1
  echo "$1 $Z çıkış $? süre $(( $(date +%s) - bas )) sn :: $(grep '^\[kanit\] birlesik' "$O/duman-$1-$n.out" | cut -c1-170)"
done
