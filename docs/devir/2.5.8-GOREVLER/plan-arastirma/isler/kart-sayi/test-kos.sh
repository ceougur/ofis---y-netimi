#!/bin/bash
# test-kos.sh <ağaç> <dosya...>  → her dosya ayrı süreçte; özet satırı
K=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-sayi; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$K/tmp; A=$1; shift; cd $A || exit 1
for f in "$@"; do timeout 280 node --disable-warning=ExperimentalWarning --test --test-reporter=tap test/$f > $K/tmp/son.tap 2>&1; c=$?; echo "$f çıkış $c $(grep -aE '^# (tests|pass|fail|cancelled|skipped)' $K/tmp/son.tap | tr -d '#' | tr '\n' ' ')"; [ $c -ne 0 ] && grep -aE "^ *not ok" $K/tmp/son.tap | head -12 | cut -c1-220; done
