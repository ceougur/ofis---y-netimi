#!/bin/bash
# kos-tohum.sh <ağaç> <çıktı klasörü> <tohum…> — sırayla, her biri 5.000 işlem (UTC); çıkış kodu ve özet satırı dosyaya
A=$1; O=$2; shift 2; mkdir -p "$O/tmp"; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR="$O/tmp" TZ=UTC
for t in "$@"; do ( cd "$A" && bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 5400 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --islem 5000 --tohum $t --tohumlar 1 ) > "$O/t$t.out" 2>&1; r=$?; echo "$(date -u +%H:%M:%S) tohum $t çıkış $r · $(grep -E "^Tohum $t:" "$O/t$t.out" | cut -c1-120) · $(grep -cE '✗ UYUŞMAZLIK' "$O/t$t.out") uyuşmazlık" >> "$O/ozet.txt"; done
