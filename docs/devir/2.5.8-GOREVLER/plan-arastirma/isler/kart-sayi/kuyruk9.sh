#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while ! grep -q BITTI6 kuyruk6.txt; do sleep 3; done
N="timeout 200 node --disable-warning=ExperimentalWarning"
$N eski-devir.mjs yaz $K/kopyab $K/tmp/eskiveri 2>&1 | tail -5; rm -rf tmp/ev1 tmp/ev2; cp -r tmp/eskiveri tmp/ev1; cp -r tmp/eskiveri tmp/ev2
for x in "kopyab ev1" "kopya ev2"; do set -- $x; echo "== $1"; $N eski-devir.mjs oku $K/$1 $K/tmp/$2 2>&1 | tail -8; done
echo BITTI9
