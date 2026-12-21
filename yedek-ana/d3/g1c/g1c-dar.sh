#!/bin/bash
# G1c dar testleri (değişen alan + hof-plans.js okuyan komşular + kaynak tarayıcılar) — iki TZ, G1c ağacında.
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1c/dar
R=/root/destek-ortam/ana-yk/g1c
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
mkdir -p $D
F="test/g1-kart-notlari-253.test.mjs test/g1-tahsilat-siniri-253.test.mjs test/p0-kilit-artimli-253.test.mjs test/whatsapp-onizleme-olcek-248.test.mjs test/form-izolasyon.test.mjs test/kapi-para-245.test.mjs test/birlesik-tur3-yaris-250.test.mjs test/tyk-birlesik8-ekranlar-250.test.mjs test/yazim-duzeni.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
for tz in UTC Europe/Istanbul; do et=$(echo $tz | tr '/' '-')
  ( cd $R && TZ=$tz timeout -k 10 3000 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $F ) > $D/dar-$et.tap 2>&1
  echo "$et çıkış $? · $(grep -aE '^# (tests|pass|fail|cancelled|skipped|todo) ' $D/dar-$et.tap | tr '\n' ' ')"
done
