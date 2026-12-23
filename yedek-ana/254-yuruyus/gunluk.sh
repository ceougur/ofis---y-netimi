#!/bin/bash
# Kullanım: gunluk.sh <ağaç> <etiket> [betik]   → resimler ve metin: 254-hazirlik/yuruyus/<etiket>/
A="$1"; O=/root/destek-ortam/254-hazirlik/yuruyus/$2; B=${3:-gunluk-254.mjs}; mkdir -p "$O/gecici"
export DEPO="$A" EKRAN_DIR="$O" TMPDIR="$O/gecici" HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules YER_BEKLE=${YER_BEKLE:-7000} ONCELIK=${ONCELIK:-3}
cd "$A" && bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SURE:-600} node /root/destek-ortam/ana-yedek/yedek-ana/254-yuruyus/$B > "$O/cikti.txt" 2>&1; C=$?; echo "$2 çıkış $C · $(tail -1 "$O/cikti.txt" | cut -c1-200)"
