#!/bin/bash
# S7-B1 düzenek koşucusu: bash kos.sh <sınıf a|b|c> <kanıt klasörü> "<ağaç> <TZ>" ...  (her biri sırayla; yük sarıcısıyla; TMPDIR diskte)
S=$1; K=$2; shift 2
mkdir -p "$K"
for spec in "$@"; do
  set -- $spec; ad=$1; tz=$2; tzk=$(echo "$tz" | tr '/' '-' | tr 'A-Z' 'a-z')
  if ! bash /root/destek-ortam/s7b1/betik/$S-hazirla.sh /root/destek-ortam/s7b1/$ad $ad >/dev/null; then echo "$ad hazırlanamadı"; continue; fi
  ( cd /root/destek-ortam/s7b1/$ad && TZ=$tz S7B1_KANIT=$K HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/s7b1/tmp timeout 1500 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-concurrency=1 /root/destek-ortam/s7b1/betik/$S-$ad.test.mjs > "$K/$S-$ad-$tzk.tap" 2>&1 )
  r=$?
  echo "$(date -u +%H:%M:%S) $S $ad $tz çıkış $r $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$K/$S-$ad-$tzk.tap" | tr '\n' ' ')"
  grep -E "^    not ok|^not ok" "$K/$S-$ad-$tzk.tap" | cut -c1-160
done
