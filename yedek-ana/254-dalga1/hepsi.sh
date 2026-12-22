#!/bin/bash
# hepsi.sh <etiket> [paket …] — paketlerin bütün kabul betiklerini koşar (3 yer; kos.sh), özet yazar. Bugünkü programda: BAYRAK=--bugun (varsayılan). Yeni kodda: BAYRAK= KOK=<ağaç>.
D=/root/destek-ortam/254-hazirlik/dalga1; e=$1; shift; paketler=${*:-tablo waresim ekran operator devir devirwa}; B=${BAYRAK---bugun}; O=$D/ozet-$e.txt; : > $O
for p in $paketler; do for f in $D/$p/kabul-*.mjs; do b=$(basename $f); case $b in *ortak*) continue;; esac; echo "$p $b"; done; done |
xargs -P 3 -L 1 bash -c 'D=/root/destek-ortam/254-hazirlik/dalga1; s=$(date +%s); CIKTI='$e'-${1%.mjs}.txt SURE=${SURE:-160} bash $D/kos.sh $0 $1 '$B' >/dev/null 2>&1; k=$?; printf "%-9s %-34s çıkış %s  %3s sn  %s\n" "$0" "$1" "$k" "$(( $(date +%s)-s ))" "$(grep -a "^hücre" $D/$0/'$e'-${1%.mjs}.txt | tail -1)" >> '$O
sort $O; echo "betik $(wc -l < $O) · çıkış 0 olan $(grep -c "çıkış 0 " $O)"
