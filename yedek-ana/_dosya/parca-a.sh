#!/bin/bash
# D5 TUR 1 ana oturum yeniden koşusu — PARÇA A (ders 16): saf + kaynak tarayıcılar, üç D5 e2e'si, devirsiz DOM eski ↔ yeni, eski kod kırmızısı; iki TZ.
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-d5
YENI=/dev/shm/ana-d5; ESKI=/dev/shm/ana-d5-eski; V251=/dev/shm/ana-d5-v251
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194
mkdir -p /dev/shm/ana-d5-tmp $K/kanit; export TMPDIR=/dev/shm/ana-d5-tmp KANIT_DIR=$K/kanit
cat /proc/loadavg > $K/a-yuk-basta-${1//\//-}.txt
for tz in ${1:?TZ ver}; do n=${tz//\//-}; export TZ=$tz
  cd $YENI || exit 1
  node tools/kanit.mjs kos d5-saf-$n -- node --test test/devir-d5-saf.test.mjs test/yazim-duzeni.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs > /dev/null 2>&1; echo "saf $n $?" >> $K/a-ozet.txt
  mkdir -p $K/ekran-$n
  EKRAN_DIR=$K/ekran-$n node tools/kanit.mjs kos d5-devir-$n -- node test/e2e/senaryo-d5-devir-252.mjs > /dev/null 2>&1; echo "devir e2e $n $?" >> $K/a-ozet.txt
  D5_V251=$V251 node tools/kanit.mjs kos d5-v251-$n -- node test/e2e/senaryo-d5-v251-devir-252.mjs > /dev/null 2>&1; echo "v251 e2e $n $?" >> $K/a-ozet.txt
  D5_DOM_OUT=$K/dom-yeni-$n.json node tools/kanit.mjs kos d5-dom-yeni-$n -- node test/e2e/senaryo-d5-devirsiz-dom-252.mjs > /dev/null 2>&1; echo "dom yeni $n $?" >> $K/a-ozet.txt
  DEPO=$ESKI D5_DOM_OUT=$K/dom-eski-$n.json node tools/kanit.mjs kos d5-dom-eski-$n -- node test/e2e/senaryo-d5-devirsiz-dom-252.mjs > /dev/null 2>&1; echo "dom eski $n $?" >> $K/a-ozet.txt
  cmp $K/dom-yeni-$n.json $K/dom-eski-$n.json && echo "dom eşit $n" >> $K/a-ozet.txt || echo "dom FARKLI $n" >> $K/a-ozet.txt
  cd $ESKI || exit 1
  node tools/kanit.mjs kos d5-eski-saf-$n -- node --test test/devir-d5-saf.test.mjs > /dev/null 2>&1; echo "ESKİ saf $n $?" >> $K/a-ozet.txt
  node tools/kanit.mjs kos d5-eski-devir-$n -- node test/e2e/senaryo-d5-devir-252.mjs > /dev/null 2>&1; echo "ESKİ devir e2e $n $?" >> $K/a-ozet.txt
done
cat /proc/loadavg > $K/a-yuk-sonda-${1//\//-}.txt
