#!/bin/bash
# hepsi.sh — düzeltilmiş kopyada dar kontrolün betikleri + 9-ek; çıktı cikti/
cd /root/destek-ortam/ana-yk/om-duzelt || exit 1; mkdir -p cikti tmp
export TMPDIR=$PWD/tmp PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9
sed -i 's#`${B}/site`, db)#"/root/destek-ortam/ana-yk/site-om", db)#' 5-akis.mjs
for b in "$@"; do bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 300 node $b.mjs > cikti/$b.txt 2>&1; echo "== $b çıkış $?"; cut -c1-${GEN:-420} cikti/$b.txt; done
