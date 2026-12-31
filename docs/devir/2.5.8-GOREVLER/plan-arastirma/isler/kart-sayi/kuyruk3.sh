#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while ! grep -q BITTI kuyruk2.txt; do sleep 3; done
R=/home/user/ofis---y-netimi; Z=$R/docs/devir/2.5.7-DENETIM/ornek
mkdir -p kopyab/test; [ -d kopyab/server ] || { cp -r $R/server $R/package.json kopya/client kopyab/; cp -r kopya/test/fixtures kopya/test/mutabakat kopya/test/banka-210-ortak.mjs kopya/test/helpers.mjs kopyab/test/; ln -sfn $R/node_modules kopyab/node_modules; }
for t in 24 31 33 41; do for a in kopyab kopya; do INV=1 timeout 280 node --disable-warning=ExperimentalWarning $Z/fuzz.mjs $K/$a $t 60 2>&1 | tail -1; done; done
for f in soru k22b k23 k2463 k31 k67 k7n k92 n102; do for a in kopyab kopya; do DIZI=$Z/$f.json timeout 100 node --disable-warning=ExperimentalWarning $Z/fuzz.mjs $K/$a 1 1 > ornek-$f-$a.txt 2>&1; done; echo "$f $(diff ornek-$f-kopyab.txt ornek-$f-kopya.txt | grep -c '^[<>]')"; done
echo BITTI3
