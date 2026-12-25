#!/bin/bash
# tek.sh <ağaç> <tz> <çıktı> <test dosyası…>
A=$1; Z=$2; C=$3; shift 3; cd "$A" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=$Z
YER=5 ONCELIK=${ONCELIK:-3} bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SN:-1500} node --test --test-reporter=tap --test-concurrency=${ES:-1} "$@" > "$C" 2>&1; echo "çıkış $?" >> "$C"
grep -E "^# (tests|pass|fail|skipped|cancelled)|^çıkış" "$C" | tr '\n' ' '; echo
