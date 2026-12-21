#!/bin/bash
# G1c: düzeltilmiş P0 testi — G1c iki TZ (dosyanın bütün testleri) + G1 tabanı (eski kod, test (1)) İstanbul.
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1c/p0
R=/root/destek-ortam/ana-yk/g1c; W=/root/destek-ortam/ana-yk/g1c-eski-p0
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p $D
for tz in UTC Europe/Istanbul; do et=$(echo $tz | tr '/' '-')
  ( cd $R && TZ=$tz timeout -k 10 2400 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap test/p0-kilit-artimli-253.test.mjs ) > $D/p0-yeni-$et.tap 2>&1
  echo "yeni $et çıkış $? · $(grep -aE '^# (tests|pass|fail|cancelled|skipped|todo) ' $D/p0-yeni-$et.tap | tr '\n' ' ')"
done
( cd $W && TZ=Europe/Istanbul timeout -k 10 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap --test-name-pattern="\(1\)" test/p0-kilit-artimli-253.test.mjs ) > $D/p0-eski-Europe-Istanbul.tap 2>&1
echo "eski İST çıkış $? · $(grep -aE '^# (tests|pass|fail|cancelled|skipped|todo) ' $D/p0-eski-Europe-Istanbul.tap | tr '\n' ' ')"
