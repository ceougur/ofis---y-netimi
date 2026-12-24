#!/bin/bash
# e2e1.sh <ağaç> <etiket> <senaryo> [YALNIZ]: tek ekran denemesi; DIL=C.UTF-8: tarih kutusu ay/gün/yıl bekleyen senaryolar (gider-255-ortak) (çıktı ek-tmp/<etiket>.txt)
A=$1; E=$2; S=$3; T=/root/destek-ortam/ana-yk/ek-tmp/tmp-$E; mkdir -p "$T"; cd "$A" || exit 1
YALNIZ="$4" EKRAN_DIR=/root/destek-ortam/ana-yk/ek-tmp/ekran-$E LANG=${DIL-tr_TR.UTF-8} TMPDIR="$T" PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "${SURE:-420}" node test/e2e/$S.mjs > /root/destek-ortam/ana-yk/ek-tmp/$E.txt 2>&1
K=$?; rm -rf "$T"; echo "$E çıkış $K · $(grep -cE '^\s*(✓|✔)' /root/destek-ortam/ana-yk/ek-tmp/$E.txt) geçti"; grep -E "✗|✖|HATA|beklenen|FAIL" /root/destek-ortam/ana-yk/ek-tmp/$E.txt | cut -c1-260 | head -12
