#!/bin/bash
# tohum 256, ilk 200 işlem, HER işlemde doğrulama: 192. işlemin reddi seyrek doğrulamanın (--her 25) ürünü mü?
T=/root/destek-ortam/ana-yk/ek-tmp; export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=UTC
kos() { mkdir -p $T/tmp-$2; ( cd $1 && TMPDIR=$T/tmp-$2 ONCELIK=4 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 400 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --tohum 256 --tohumlar 1 --islem 200 --her 1 --eszamanli 0 > $T/$2.txt 2>&1 ); echo "$2 çıkış $?"; rm -rf $T/tmp-$2; grep "✗\|✓\|^Tohum" $T/$2.txt | cut -c1-420 | head -4; }
kos /root/destek-ortam/ana-yk/rest-dene mt256c-254; kos /root/destek-ortam/ana-yk/aday-255 mt256c-aday; echo BİTTİ
