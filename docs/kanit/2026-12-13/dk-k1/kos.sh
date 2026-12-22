#!/bin/bash
# DK-K1: tek senaryo koşusu. Kullanım: kos.sh <ad> <senaryo dosyası (mutlak)> [DEPO]
# Çıktı: /root/destek-ortam/dk-k1/<ad>.log (+ .cikis); ekran görüntüleri /root/destek-ortam/dk-k1/ekran-<ad>/
ad=$1; dosya=$2; depo=$3
mkdir -p /root/destek-ortam/dk-k1/tmp
export TMPDIR=/root/destek-ortam/dk-k1/tmp PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 EKRAN_DIR=/root/destek-ortam/dk-k1/ekran-$ad
[ -n "$depo" ] && export DEPO=$depo
cd "$(dirname "$dosya")/../.." || exit 1
bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1700 node "$dosya" > /root/destek-ortam/dk-k1/$ad.log 2>&1
echo $? > /root/destek-ortam/dk-k1/$ad.cikis
