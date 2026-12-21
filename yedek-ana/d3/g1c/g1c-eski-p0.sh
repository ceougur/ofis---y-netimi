#!/bin/bash
# G1c eski kod kırmızısı: YENİ P0 testi (S-K4B3-1 = C ayrımı) G1 tabanında (t253-g1-taban = 0f07fcb3d) — test (1) yalnız; İstanbul.
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1c/eski
W=/root/destek-ortam/ana-yk/g1c-eski-p0
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p $D
( cd $W && TZ=Europe/Istanbul timeout -k 10 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap --test-name-pattern="\(1\)" test/p0-kilit-artimli-253.test.mjs ) > $D/p0-eski-Europe-Istanbul.tap 2>&1
echo "eski P0 çıkış $? · $(grep -aE '^# (tests|pass|fail|cancelled|skipped|todo) ' $D/p0-eski-Europe-Istanbul.tap | tr '\n' ' ')"
