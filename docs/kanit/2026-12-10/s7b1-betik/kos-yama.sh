#!/bin/bash
# S7-B1: verilen ağaçta test dosyalarını iki TZ'de koşar; TAP + çıkış kodu + özet satırları kanıta.
# Kullanım: bash kos-yama.sh <ağaç> <kanıt klasörü> <etiket> <tz...> -- <test dosyaları...>
A=$1; K=$2; E=$3; shift 3
TZS=()
while [ "$1" != "--" ]; do TZS+=("$1"); shift; done
shift
mkdir -p "$K" /root/destek-ortam/s7b1/tmp
cd "$A" || exit 1
for tz in "${TZS[@]}"; do
  tzk=$(echo "$tz" | tr '/' '-' | tr 'A-Z' 'a-z')
  out="$K/$E-$tzk.tap"
  bas=$(date -u +%H:%M:%S)
  TZ=$tz TMPDIR=/root/destek-ortam/s7b1/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 1700 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-reporter=tap --test-concurrency=1 "$@" > "$out" 2>&1
  rc=$?
  echo "== $E $tz çıkış $rc ($bas → $(date -u +%H:%M:%S) UTC)"
  echo "# S7-B1 çıkış kodu $rc; ağaç $A; commit $(git rev-parse --short HEAD); değişen: $(git diff --name-only | tr '\n' ' ')" >> "$out"
  grep -E "^# (tests|pass|fail|cancelled|skipped|todo) " "$out" | tr '\n' ' '; echo
  grep -E "^not ok|^    not ok|^        not ok" "$out" | head -20
done
