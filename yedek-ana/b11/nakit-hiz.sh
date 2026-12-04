#!/bin/bash
# D4a TUR 11 — İş 7 ek: nakit-hiz.mjs'i taban / bu tur sırayla üç tur (aynı veri kopyası). Çağrı: flock -x -w 3600 <scratchpad>/olcum.lock bash nakit-hiz.sh <TZ>
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
ESKI=/home/user/ofis---y-netimi
YENI=/dev/shm/ana-a611
V=/dev/shm/ana-a611-veri/nakit
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=$1 TMPDIR=/dev/shm/ana-a611-tmp
OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1
export OLCUM_PAROLA
mkdir -p /dev/shm/ana-a611-tmp; rm -rf "$V" && mkdir -p "$V/backups" && cp -a $S/ana-kabul/temiz-100k/data "$V/data" || exit 1
echo "kilit alındı $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg)"
sleep 60
for tur in 1 2 3; do
  for et in eski yeni; do
    if [ $et = eski ]; then KOD=$ESKI; else KOD=$YENI; fi
    L=$(cut -d' ' -f1 /proc/loadavg)
    echo "=== tur $tur · $et · $(date -u +%H:%M:%S) · $(awk -v l="$L" 'BEGIN{ print (l > 2 ? "GEÇERSİZ (yük > 2)" : "GEÇERLİ") }')"
    timeout -k 5 600 node --disable-warning=ExperimentalWarning /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/ana-a611/b11/nakit-hiz.mjs $KOD "$V"; echo "çıkış $?"
  done
done
rm -rf "$V"
echo "=== bitti $(date -u +%H:%M:%S) · $(cat /proc/loadavg)"
