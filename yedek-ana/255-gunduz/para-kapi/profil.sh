#!/bin/bash
# profil.sh <ağaç> <etiket>: tanı koşusu (sıradan bir yer; süreler yaklaşık)
D=/root/destek-ortam/255-dalga1/para/kapi; V=/root/destek-ortam/255-dalga1/para/kapi/profil-veri
df --output=avail -BG / | tail -1
mkdir -p $V && cp -r $D/hazir/. $V/ || exit 1
HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 node $D/profil.mjs "$1" $V $D/profil-$2 ; e=$?
rm -r /root/destek-ortam/255-dalga1/para/kapi/profil-veri; echo "CIKIS=$e"; exit $e
