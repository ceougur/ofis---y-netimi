#!/bin/bash
# Birleşik tur K — komşu testleri parça parça. Kullanım: komsu.sh <TZ> <parça boyu> [ilk parça no]
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a410c1a592262eeaa
Z=$1; B=$2; ILK=${3:-1}
n=$(echo "$Z" | cut -c1-3 | tr 'A-Z' 'a-z')
O=/root/destek-ortam/birlesik-k/komsu-out
mkdir -p $O
mapfile -t F < <(cut -d' ' -f2 /root/destek-ortam/birlesik-k/komsu-liste.txt)
i=0; p=0
while [ $i -lt ${#F[@]} ]; do
  p=$((p+1))
  parca=("${F[@]:$i:$B}")
  i=$((i+B))
  [ $p -lt $ILK ] && continue
  bas=$(date +%s)
  timeout -k 5 1200 bash /root/destek-ortam/birlesik-k/kos.sh "$W" "birlesik-k-komsu-$n-$p" "$Z" node --test "${parca[@]}" > "$O/$n-$p.out" 2>&1
  c=$?
  echo "parça $p ($Z) çıkış $c süre $(( $(date +%s) - bas )) sn :: $(grep '^\[kanit\] birlesik' "$O/$n-$p.out" | cut -c1-170)"
done
