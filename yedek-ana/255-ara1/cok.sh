#!/bin/bash
# Bağımsız modelin ek tohumları (KDV payı); $1 ağaç, $2 çıktı
cd /root/destek-ortam/ana-yk/ek-tmp/suzgec/dk4 || exit 1
mkdir -p tmp/cok
export DEPO="$1" TMPDIR=/root/destek-ortam/ana-yk/ek-tmp/suzgec/dk4/tmp/cok TZ=UTC NODE_NO_WARNINGS=1 HUKUK_LICENSE_URL=http://127.0.0.1:9
: > "$2"
for s in 41 42 43 44 45 46 47 48; do timeout 240 node b4.mjs $s 30 0 2>&1 | grep -E "FARK|^tohum" | cut -c1-500 >> "$2"; done
for s in 51 52 53 54; do timeout 240 node b4.mjs $s 30 1 2>&1 | grep -E "FARK|^tohum" | cut -c1-500 >> "$2"; done
grep -c "fark 0" "$2"; grep "FARK" "$2" | head -5
