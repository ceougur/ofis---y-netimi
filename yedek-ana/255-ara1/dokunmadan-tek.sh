#!/bin/bash
# dokunmadan-tek.sh <ağaç> <senaryo: para|genel|fatura> <adım,…> <çıktı>: dokunmadan kaydet taramasının seçili adımları, tek tur
cd "$1" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TZ=${TZ:-Europe/Istanbul} YALNIZ=$3 EKRAN_DIR=/root/destek-ortam/ana-yk/ek-tmp/son-tur/resim
[ -n "$TEKTUR" ] && export TEK=1
YER=5 ONCELIK=3 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 600 node test/e2e/senaryo-dokunmadan-$2.mjs > "$4" 2>&1; echo "çıkış $?" >> "$4"
