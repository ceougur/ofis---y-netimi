#!/bin/bash
# ocak-kos.sh <etiket> <harfler> <hücre…> — her hücre kendi şirketinde, koşular sıradan (yuk-yer.sh)
D=/root/destek-ortam/254-hazirlik/d1t2; E=$1; P=$2; shift 2; cd $D
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul
tek() { # harf hücre
  case $1 in y) K=${YENI:-/root/destek-ortam/ana-yk/d1t2-254}; V=1; U=0;; e) K=/root/destek-ortam/dk-d1/eski; V=1; U=0;; v) K=/root/destek-ortam/ana-yk/son3; V=1; U=0;; t) K=/root/destek-ortam/ana-yk/d1t2-254; V=0; U=1;; esac
  export ISLER=$(python3 -I ocak-supheli.py tsv $2 | cut -f2) KILITSIZ=$U TMPDIR=$D/tmp/$E-$2-$1; mkdir -p $TMPDIR
  timeout -k 5 200 node --no-warnings $D/kos.mjs $K $V 1 1 $D/cikti/$E-$2-$1.json ${IK:-0} > $D/cikti/$E-$2-$1.gunluk 2>&1; rmdir $TMPDIR 2>/dev/null
}
export -f tek; export E D IK YENI
for p in $(echo $P | fold -w1); do for h in "$@"; do echo "$p $h"; done; done | xargs -P 2 -L 1 bash -c 'tek $0 $1'
