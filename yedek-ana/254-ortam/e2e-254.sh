#!/bin/bash
# Tek senaryo: e2e-254.sh <ağaç> <senaryo> <çıktı adı> ; görüntüler dalga1b-tmp/<çıktı adı>/
A=$1; S=$2; O=$3; T=/root/destek-ortam/ana-yk/dalga1b-tmp; mkdir -p "$T/$O" "$T/t-$O"; cd "$A" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules TMPDIR="$T/t-$O" SHOTS="$T/$O" E2E_SHOTS="$T/$O"
ONCELIK=${ONCELIK:-9} bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "${SURE:-560}" node "test/e2e/$S.mjs" > "$T/$O.txt" 2>&1; echo "çıkış $? · $(date -u +%H:%M)" >> "$T/$O.txt"
grep -E "✗|SONUÇ|çıkış|denetim|geçti," "$T/$O.txt" | cut -c1-300
