#!/bin/bash
# tohum 256, 1.200 işlem, 25 işlemde bir doğrulama: yayındaki 2.5.4 ve birleşik kod
T=/root/destek-ortam/ana-yk/ek-tmp; export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=UTC
kos() { mkdir -p $T/tmp-$2; ( cd $1 && TMPDIR=$T/tmp-$2 ONCELIK=5 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --tohum $3 --tohumlar 1 --islem 1200 --her 25 --eszamanli 0 > $T/$2.txt 2>&1 ); echo "$2 çıkış $?"; rm -rf $T/tmp-$2; grep "^✗\|^  ✗" $T/$2.txt | cut -c1-420 | head -4; }
kos /root/destek-ortam/ana-yk/rest-dene mt256-254 256; kos /root/destek-ortam/ana-yk/nr-255 mt256-nr 256; echo BİTTİ
