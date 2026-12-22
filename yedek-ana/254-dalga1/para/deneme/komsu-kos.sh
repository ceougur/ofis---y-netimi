#!/bin/bash
# komsu-kos.sh <kök> <etiket> <liste dosyası> [parça] — komşu testlerini verilen ağaçta parça parça koşar (yük yuk-yer.sh'ten); özet para254-tmp/d1/<etiket>-ozet.txt
K=$1; E=$2; L=$3; N=${4:-2}; O=/root/destek-ortam/ana-yk/para254-tmp/d1/$E; OZ=$O-ozet.txt; mkdir -p "$O" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 YER_BEKLE=7000 TZ=${TZ:-Europe/Istanbul}
cd "$K" || exit 1; echo "== $E · $(git log -1 --format='%h %s' | cut -c1-80) · $(git status --porcelain | grep -vc node_modules) değişik dosya · $(wc -l < "$L") test dosyası · $(date -u +%H:%M)" > "$OZ"
split -n r/$N -d "$L" "$O/liste-"
for f in "$O"/liste-??; do p=${f##*-}; mkdir -p "$O/tmp-$p"
  ( TMPDIR=$O/tmp-$p bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "${SURE:-5400}" node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $(cat "$f") > "$O/$p.out" 2>&1; k=$?
    echo "$(date -u +%H:%M) parça $p çıkış $k · $(grep -aE '^# (tests|pass|fail|cancelled|skipped) ' "$O/$p.out" | tr '\n' ' ')" >> "$OZ"; grep -aE '^\s*not ok ' "$O/$p.out" | cut -c1-200 | sed 's/^/    KIRMIZI: /' >> "$OZ"; [ $k = 0 ] && rm -rf "$O/tmp-$p" ) &
done; wait; echo BİTTİ >> "$OZ"; cat "$OZ"
