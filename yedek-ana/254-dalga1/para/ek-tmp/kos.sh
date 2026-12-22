#!/bin/bash
# Kullanım: kos.sh <ağaç> <etiket> <test…>  (TZ ortamdan; çıktı ek-tmp/<etiket>.txt)
A="$1"; E="$2"; shift 2; T=/root/destek-ortam/ana-yk/ek-tmp
mkdir -p "$T/tmp-$E"; cd "$A" || exit 1
TZ="${TZ:-Europe/Istanbul}" TMPDIR="$T/tmp-$E" HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 "${SURE:-600}" node --test --test-concurrency="${ES:-2}" --test-reporter=spec "$@" > "$T/$E.txt" 2>&1
K=$?; rm -rf "$T/tmp-$E"
echo "$E çıkış $K · $(grep -E '^ℹ (tests|pass|fail|cancelled|skipped|todo) ' "$T/$E.txt" | sed 's/^ℹ //' | tr '\n' ' ')"
grep -E "^\s*✖ " "$T/$E.txt" | sort -u | cut -c1-200 | head -30
exit $K
