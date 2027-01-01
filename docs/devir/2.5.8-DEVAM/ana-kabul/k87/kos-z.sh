#!/bin/bash
# kos-z.sh <tohum…>: deneme kopyasında (k672/agac) aynı tohumlar; sonuç z-*.json
S=/tmp/claude-0/s/464153500745/scratchpad; F=$S/kabul258/s89/fz; A=${A:-$S/kabul258/k672/agac}; E=${E:-z}; ISL=${ISL:-mahsup,mahsup,mahsupyeni,mahsupsil,karttan,in,alacak,alis,stokiade,iade,insil,iptal,borcsil}
for t in "$@"; do ( cd $A && DOK=$F/$E-$t.json TMPDIR=$F TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 900 node --disable-warning=ExperimentalWarning $F/fuzz-ikiz.mjs $A $t 40 $ISL 2>/dev/null | sed "s/^/$E /" ) & done; wait
