#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while ! grep -q "^SON" son.txt; do sleep 2; done
H=in,in,in,alacak,alis,stokiade,iade,insil,stoksil,borcsil,iptal
for x in "14 11" "15 43"; do set -- $x; for a in kopyab kopya; do echo "### tohum $1 cari $2 $a"; TEK=$2 timeout 200 node --disable-warning=ExperimentalWarning adim-adim.mjs $K/$a $1 50 $H 2>&1 | grep -E "^[KT] "; done; done
echo SON2
