#!/bin/bash
# e2e.sh <ağaç> <senaryo> <çıktı>
cd "$1" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TZ=${TZ:-Europe/Istanbul}
YER=5 ONCELIK=${ONCELIK:-3} YUK_SINIR=${YUK_SINIR:-6} bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SN:-1200} node "test/e2e/$2.mjs" > "$3" 2>&1; echo "çıkış $?" >> "$3"
grep -E "✗|geçti|^çıkış" "$3" | cut -c1-400 | tail -${N:-25}
