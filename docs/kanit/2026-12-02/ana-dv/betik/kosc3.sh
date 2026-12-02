#!/bin/bash
# 2.5.2 ana oturum — (c) devir birleşimi: mutasyonların yeniden koşusu (D4a-1'in 13 mutantı iki TZ; D4b-1'in uyarlanan M5'i) — sınama ağacı /dev/shm/sa-dv (37893ab8), kopya /dev/shm/sa-dv-mut.
# Sonra devir sürücüsünün parçaları kosc2.sh P3 P4 ile ayrı başlatılır. Yük → olcum.lock paylaşımlı.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-dv
K=$D/kanit
ANA=/home/user/ofis---y-netimi
AG=/dev/shm/sa-dv
kos() { # ağaç ad tz sınır komut...
  local agac=$1 ad=$2 tz=$3 sinir=$4; shift 4
  ( cd "$agac" && TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K TMPDIR=/dev/shm/dv-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-160)" >> "$K/ADIMLAR.txt"
}
mkdir -p $D/mut-d4a1 /dev/shm/dv-tmp
echo "$(date -u +%H:%M) MUTASYON YENİDEN başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
kos $AG dv-mut-d4a1-2 UTC 1800 python3 -I $D/mutant-d4a1.py $D/mut-d4a1
kos $AG dv-mut-d4b1-M5 UTC 900 python3 -I $D/mutant-d4b1.py $D/mut-d4b1-M5 M5-stok-acilis-miktari
echo "$(date -u +%H:%M) MUTASYON YENİDEN bitti" >> "$K/ADIMLAR.txt"
