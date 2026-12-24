#!/bin/bash
# Bilgi satırının ekran bakışı (ana oturum); çıktı ek-tmp/ekran-krs.txt, resimler ek-tmp/ekran-krs/
T=/root/destek-ortam/ana-yk/ek-tmp; mkdir -p $T/tmp-krs
DEPO=${1:-/root/destek-ortam/ana-yk/gunluk-255} EKRAN_DIR=$T/ekran-krs LANG=tr_TR.UTF-8 TMPDIR=$T/tmp-krs PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 ONCELIK=3 \
  bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node $T/ekran-karsiliksiz.mjs > $T/ekran-krs.txt 2>&1
K=$?; rm -rf $T/tmp-krs; echo "ekran-krs çıkış $K"; cat $T/ekran-krs.txt | cut -c1-1200
