#!/bin/bash
# HIZ KABULÜ (ders 53 a): aynı verinin taze kopyalarında eski ve yeni kod, tek başına (özel kilit), eski → yeni → eski sırayla; son "eski" ölçümün oynaklığını gösterir.
# Kullanım: bash sure.sh <eski kök> <yeni kök> <ad>
A=$(cd "$(dirname "$0")" && pwd); V=/tmp/claude-0/s/464153500745/scratchpad/kabul258/veri; AD=$3
[ -d "$1/server" ] && [ -d "$2/server" ] && [ -n "$AD" ] || { echo "kullanım: sure.sh <eski kök> <yeni kök> <ad>"; exit 2; }
exec 8>/root/destek-ortam/olcum.lock; flock -x -w 1800 8 || { echo "ölçüm kilidi alınamadı"; exit 75; }
for x in "eski $1" "yeni $2" "eski2 $1"; do set -- $x; K=$V/kopya-sure-$AD; [ -e "$K" ] && { echo "kopya duruyor: $K"; exit 1; }; cp -a $V/goc "$K"; sync
  awk '{ if ($1 > 2) print "GEÇERSİZ: yük " $1 " (> 2)" }' /proc/loadavg; TZ=UTC timeout 600 node --no-warnings "$A/tara.mjs" sure "$2" "$K" "$V/sure-$AD-$1.json"; echo "$1 çıkış $?"; rm -r "$K"; done
python3 -I "$A/tara-fark.py" sure "$V/sure-$AD-eski.json" "$V/sure-$AD-yeni.json"
