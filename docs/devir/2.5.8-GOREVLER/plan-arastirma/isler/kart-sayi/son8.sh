#!/bin/bash
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; cd $K; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp
while ! grep -aqx SON7 son7.txt; do sleep 2; done
./test-kos.sh $K/kopyat $(cat komsu.txt)
echo SON8
