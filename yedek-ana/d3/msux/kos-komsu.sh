#!/usr/bin/env bash
# MS/UX düzeltme turu — birim komşuları (kaynak: ms-komsu.txt; yeni kod c1cc184de). Kullanım: bash kos-komsu.sh <TZ>
cd /root/destek-ortam/ana-yk/ms-test || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/ana-yedek/yedek-ana/d3/msux/kanit TMPDIR=/root/destek-ortam/ana-yk/tmp-ms TZ="$1"
mkdir -p "$KANIT_DIR" "$TMPDIR" || exit 1
mapfile -t L < /root/destek-ortam/ana-yedek/yedek-ana/d3/msux/komsu-listesi.txt
bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos "msux-komsu-${1//\//-}" -- node --disable-warning=ExperimentalWarning --test --test-concurrency=2 "${L[@]}"
