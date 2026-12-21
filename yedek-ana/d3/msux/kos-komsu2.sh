#!/usr/bin/env bash
# MS/UX düzeltme turu 2 — birim komşuları (komsu-listesi2.txt: turun 1 listesi ∪ donmuş defter / kilit rehberi / durma iletisi / devir iş parçacığı okuyanlar; kod t253-msux-aday2 = 5726afedd).
# Kullanım: bash kos-komsu2.sh <TZ>
cd /root/destek-ortam/ana-yk/ms-test || exit 1
[ "$(git rev-parse --short=9 HEAD)" = 5726afedd ] || { echo "ağaç 5726afedd değil"; exit 1; }
[ -z "$(git status --porcelain | grep -v node_modules)" ] || { echo "ağaç temiz değil"; exit 1; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/ana-yedek/yedek-ana/d3/msux/kanit TMPDIR=/root/destek-ortam/ana-yk/tmp-ms TZ="$1"
mkdir -p "$KANIT_DIR" "$TMPDIR" || exit 1
mapfile -t L < /root/destek-ortam/ana-yedek/yedek-ana/d3/msux/komsu-listesi2.txt
bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos "msux2-komsu-${1//\//-}" -- node --disable-warning=ExperimentalWarning --test --test-concurrency=2 "${L[@]}"
