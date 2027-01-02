# hazır 2: incelemecinin betikleri + komşu sınamalar; bash dug.sh <ağaç>
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; K=/home/user/ofis---y-netimi/docs/devir/2.5.8-DEVAM/ana-kabul/dar12/kos.sh; D=$B/dar12/kalan-dugme; A=$1; O=$B/kurt/pk/dug; mkdir -p $O
for b in s1 s2 s3 s4 rast2; do bash $K kalan-dugme $D/$b.mjs $A $([ $b = rast2 ] && echo 11 90) > $O/$b.txt 2>&1; done
for t in "7 60" "2024 150" "31 150" "77 150"; do set -- $t; bash $K kalan-dugme $D/rast.mjs $A $1 $2 > $O/rast-$1.txt 2>&1; tail -2 $O/rast-$1.txt; done
for f in kalan-avans-258 kalan-alacak-258 kapora-kurallari-258; do [ -e $A/test/$f.test.mjs ] && { bash $K kalan-dugme $A/test/$f.test.mjs > $O/$f.txt 2>&1; echo "$f $(grep -E '^ℹ (pass|fail)' $O/$f.txt | tr '\n' ' ')"; }; done
