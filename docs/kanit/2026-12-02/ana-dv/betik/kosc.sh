#!/bin/bash
# 2.5.2 ana oturum — (c) DEVİR SÜRÜCÜSÜ (t251-sur) + D4a TUR 1 (t252-d4a1-uc) + D4b TUR 1 (t252-d4b1-uc) TEK sınama ağacında (/dev/shm/sa-dv = 94aef13c + üç birleşim, bellekte).
# Kullanım: bash kosc.sh P1 P2 …  (parçalar sırayla; her adım ayrı kanıt kaydı, her biri < 30 dk — TEST BÖLME; yük koşusu → olcum.lock paylaşımlı, ders 52).
#  P1: D4a-1 yeni testler (36 beklenir) + D4b-1 yeni testler (34) — iki TZ
#  P2: eski kod kırmızısı — t252-d4a-taban + D4a-1 yeni testleri + fikstürleri; t252-d4b1-taban + D4b-1 yeni testleri + fikstürü (ayrı kopyalar git archive ile, docs/kanit hariç — ders 23, 51) — iki TZ
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-dv
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-dv
mkdir -p "$K" /dev/shm/dv-tmp
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 KANIT_DIR=$K timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-150)" >> "$K/ADIMLAR.txt"
}
D4A1_TESTLER="test/devir-d4a1-goc.test.mjs test/devir-d4a1-taban.test.mjs test/devir-d4a1-uzman.test.mjs test/devir-d4a1-modul.test.mjs"
D4B1_TESTLER="test/devir-d4b1-uygula.test.mjs test/devir-d4b1-durma.test.mjs test/devir-d4b1-sinif.test.mjs"
for parca in "$@"; do
  echo "$(date -u +%H:%M) PARÇA $parca başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
  case $parca in
  P1)
    for tz in UTC Europe/Istanbul; do
      t=${tz##*/}
      kos $AG dv-d4a1-yeni-$t $tz 1500 env TMPDIR=/dev/shm/dv-tmp node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $D4A1_TESTLER
      kos $AG dv-d4b1-yeni-$t $tz 1500 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $D4B1_TESTLER
    done ;;
  P2)
    E1=/dev/shm/sa-dv-d4a-eski; E2=/dev/shm/sa-dv-d4b1-eski
    if [ ! -e $E1 ]; then
      mkdir $E1 && git -C $ANA archive t252-d4a-taban | tar -x -C $E1 --exclude=docs/kanit && ln -s $ANA/node_modules $E1/node_modules \
        && for f in $D4A1_TESTLER test/fixtures/devir-d4a-yeni-yil.mjs; do cp $AG/$f $E1/$f || exit 1; done && cp -r $AG/test/fixtures/d4a1-v250 $E1/test/fixtures/ \
        || { echo "$(date -u +%H:%M) d4a-eski KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    fi
    if [ ! -e $E2 ]; then
      mkdir $E2 && git -C $ANA archive t252-d4b1-taban | tar -x -C $E2 --exclude=docs/kanit && ln -s $ANA/node_modules $E2/node_modules \
        && for f in $D4B1_TESTLER test/fixtures/devir-d4b1-ortak.mjs; do cp $AG/$f $E2/$f || exit 1; done \
        || { echo "$(date -u +%H:%M) d4b1-eski KURULAMADI" >> "$K/ADIMLAR.txt"; exit 1; }
    fi
    for tz in UTC Europe/Istanbul; do
      t=${tz##*/}
      kos $E1 dv-d4a1-eski-$t $tz 1500 env TMPDIR=/dev/shm/dv-tmp node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $D4A1_TESTLER
      kos $E2 dv-d4b1-eski-$t $tz 1500 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $D4B1_TESTLER
    done ;;
  esac
  echo "$(date -u +%H:%M) PARÇA $parca bitti" >> "$K/ADIMLAR.txt"
done
echo "$(date -u +%H:%M) BITTI $*" >> "$K/ADIMLAR.txt"
