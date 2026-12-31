#!/bin/bash
# kosu.sh <ağaç adı: bugun|kopya> <ek> <tohum> <adet> <işlemler>
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
A=$K/$1; [ "$1" = bugun ] && A=/home/user/ofis---y-netimi
DOK=$K/fi-$2-$3.json timeout 280 node --disable-warning=ExperimentalWarning $K/fuzz-ikiz.mjs $A $3 $4 $5 2>&1 | tail -3 | sed "s/^/$2 /"
