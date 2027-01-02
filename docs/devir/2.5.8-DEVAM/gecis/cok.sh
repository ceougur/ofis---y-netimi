# cok.sh <etiket> <cari> <boy> <tohum…>
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; e=$1; c=$2; b=$3; shift 3
for t in "$@"; do bash $B/kurt/gecis/kos.sh $t $c $b $e; python3 -I $B/kurt/gecis/sinif.py $B/kurt/gecis/v-$e$t; d=$B/kurt/gecis/v-$e$t/data; [ -d "$d" ] && rm -r "$d"; done
