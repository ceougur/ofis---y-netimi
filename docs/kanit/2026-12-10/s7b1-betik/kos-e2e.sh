#!/bin/bash
# S7-B1: e2e senaryolarını tek tek koşar (verilen TZ), her biri için çıkış kodu + son satırlar. Kullanım: bash kos-e2e.sh <ağaç> <kanıt klasörü> <etiket> <tz> <dosya...>
A=$1; K=$2; E=$3; TZV=$4; shift 4
mkdir -p "$K/$E" /root/destek-ortam/s7b1/tmp
cd "$A" || exit 1
ozet="$K/$E/ozet.txt"
: > "$ozet"
for f in "$@"; do
  ad=$(basename "$f" .mjs)
  bas=$(date -u +%H:%M:%S)
  TZ=$TZV TMPDIR=/root/destek-ortam/s7b1/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 timeout 900 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning "$f" > "$K/$E/$ad.log" 2>&1
  rc=$?
  satir="$ad çıkış $rc ($bas → $(date -u +%H:%M:%S) UTC, TZ $TZV)"
  echo "$satir" | tee -a "$ozet"
  if [ $rc -ne 0 ]; then tail -8 "$K/$E/$ad.log" | cut -c1-400 | sed 's/^/    /' | tee -a "$ozet"; fi
done
echo "# S7-B1 ağaç $A commit $(git rev-parse --short HEAD)" >> "$ozet"
