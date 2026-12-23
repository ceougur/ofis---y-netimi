#!/bin/bash
# dk-d2t2'nin iki notu: geri.sh <etiket> <kod> <evrak|pos>  (ek ortam: GUN, HANGI, BAGSIZ)
D=/root/destek-ortam/254-hazirlik/dalga2/yenile/dk2; cd $D
HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul TMPDIR=$D/tmp ONCELIK=3 YER_BEKLE=3000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node geri.mjs "$2" "$3" > $D/geri-$1.txt 2>&1; C=$?; echo "== $1 çıkış $C"; cut -c1-420 $D/geri-$1.txt
