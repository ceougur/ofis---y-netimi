#!/bin/bash
# İÇERİK TARAMASI: verilen kod kökünü 100 binlik verinin taze kopyasında açar, bütün yanıtları iki parçada aynı anda toplar.
# Kullanım: bash tara.sh <kod kökü> <ad> [veri klasörü = goc] [--gun 2027-01-15] [--arsiv 2026]   → <not>/kabul258/veri/<ad>-0.json, <ad>-1.json   (karşılaştırma: tara-fark.py icerik)
A=$(cd "$(dirname "$0")" && pwd); V=/tmp/claude-0/s/464153500745/scratchpad/kabul258/veri; KOK=$1; AD=$2; G=${3:-goc}; shift 3 2>/dev/null || shift $#; EK=("$@")
[ -d "$KOK/server" ] && [ -n "$AD" ] || { echo "kullanım: tara.sh <kod kökü> <ad>"; exit 2; }
for p in 0 1; do ( K=$V/kopya-$AD-$p; [ -e "$K" ] && { echo "kopya duruyor: $K"; exit 1; }; cp -a "$V/$G" "$K" && TZ=UTC timeout 1500 node --no-warnings "$A/tara.mjs" icerik "$KOK" "$K" "$V/$AD-$p.json" --parca $p/2 "${EK[@]}"; echo "parça $p çıkış $?"; rm -r "$K" ) & done; wait
