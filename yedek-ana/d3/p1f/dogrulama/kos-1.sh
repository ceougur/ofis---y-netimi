#!/bin/bash
# P1f doğrulama 1: kâhin cari yapım listesi yeniden üretimi (UTC) + kâhin defter (UTC) + değişen alan ve kaynak tarayıcılar (iki TZ) — p1e-a ağacında
cd /root/destek-ortam/ana-yk/p1e-a || exit 1
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/dogrulama
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
git rev-parse HEAD > $O/agac-head.txt
( TZ=UTC bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz > $O/kahin-cari-yaz-UTC.txt 2>&1; echo "exit=$?" >> $O/kahin-cari-yaz-UTC.txt ) &
( TZ=UTC bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs > $O/kahin-defter-UTC.txt 2>&1; echo "exit=$?" >> $O/kahin-defter-UTC.txt ) &
L="test/p1f-iade-kayit-bagsiz-253.test.mjs test/p1f-whatsapp-gecikmis-253.test.mjs test/p1f-kapali-kart-buyutme-253.test.mjs test/devir-p345e-matris-253.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
for tz in UTC Europe/Istanbul; do
  n=$(echo $tz | tr / -)
  ( TZ=$tz bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $L > $O/degisen-$n.txt 2>&1; echo "exit=$?" >> $O/degisen-$n.txt ) &
done
wait
for f in kahin-cari-yaz-UTC kahin-defter-UTC degisen-UTC degisen-Europe-Istanbul; do
  echo "== $f"; tail -1 $O/$f.txt; grep -E "^# (tests|pass|fail|cancelled|skipped|todo) " $O/$f.txt | tr '\n' ' '; echo
done
