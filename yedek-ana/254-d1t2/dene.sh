#!/bin/bash
# dene.sh <etiket> <program harfi: y|b|e|v|t> <hücre adları… | toplu [adlar]> — her hücre ayrı şirkette (toplu: hepsi tek şirkette). Ortam: IK=1 (ikinci devir), SURUM=v2.5.3, YENILE=1
# y = düzeltilmiş kod · b = D1 kodu (birlesik6) · e = D1 öncesi · v = 2.5.3 · t = devirsiz, kilitsiz ikiz (düzeltilmiş ya da D1 kodu; aynı)
D=/root/destek-ortam/254-hazirlik/d1t2; E=$1; P=$2; shift 2
YENI=${YENI:-/root/destek-ortam/ana-yk/d1t2-254}
case $P in y) K=$YENI; V=1;; b) K=/root/destek-ortam/ana-yk/birlesik6-254; V=1;; e) K=/root/destek-ortam/dk-d1/eski; V=1;; v) K=/root/destek-ortam/ana-yk/son3; V=1;; t) K=${IKIZ:-/root/destek-ortam/ana-yk/birlesik6-254}; V=0; export KILITSIZ=1;; *) exit 2;; esac
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul}
yuru() { # <ad> <N> ; ISLER ortamda
  export TMPDIR=$D/tmp/$E-$1-$P; mkdir -p "$TMPDIR"
  timeout -k 5 ${SURE:-240} node --no-warnings $D/kos.mjs $K $V 1 $2 $D/cikti/$E-$1-$P.json ${IK:-0} 2>&1 | cut -c1-600
  rmdir "$TMPDIR" 2>/dev/null
}
if [ "$1" = toplu ]; then shift; export ISLER=$(python3 -I $D/hucreler.py toplu "$@"); yuru toplu $(python3 -I $D/hucreler.py say "$@"); exit; fi
for ad in "$@"; do export ISLER=$(python3 -I $D/hucreler.py tsv $ad | cut -f2); yuru $ad 1; done
