#!/bin/bash
# kos.sh <senaryo dosyası adı> [TZ] — üç kodda aynı anda koşar, karşılaştırır
S=$1
D=$(cd "$(dirname "$0")" && pwd); K=/root/destek-ortam/dk-ks413; A=$(cd "$D/../../../.." && pwd); ek=""; [ -n "$2" ] && ek="-${2//\//_}"
export TMPDIR=$K/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9; [ -n "$2" ] && export TZ="$2"
mkdir -p "$D/cikti"
for x in "aday $A" "v252 $K/v" "taban $K/t"; do set -- $x; (bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node --disable-warning=ExperimentalWarning "$D/$S.mjs" "$2" > "$D/cikti/$S-$1$ek.txt" 2> "$K/tmp/$S-$1.err"; echo "$1 çıkış $?") & done; wait
node "$D/karsilastir.mjs" "$S" "$ek" > "$D/cikti/$S-karsilastirma$ek.txt"; tail -1 "$D/cikti/$S-karsilastirma$ek.txt"
