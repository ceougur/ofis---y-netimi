#!/bin/bash
# 2.5.2 ana oturum — (c) birleşiminden ÖNCE CI'nin kâhin ↔ program adımları yerelde (AKIŞ kuralı): npm run test:kahin-cari ve test:kahin-defter, sınama ağacı /dev/shm/sa-dv (37893ab8), UTC (CI gibi).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/k252-dv/kanit
ANA=/home/user/ofis---y-netimi
kos() { local ad=$1 sinir=$2; shift 2
  ( cd /dev/shm/sa-dv && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K TMPDIR=/dev/shm/dv-tmp timeout -k 5 "$sinir" flock -s "$SP/olcum.lock" node $ANA/tools/kanit.mjs kos "$ad" -- "$@" > "$K/$ad.konsol" 2>&1 )
  local rc=$?
  echo "$(date -u +%H:%M) $ad çıkış $rc · $(grep -a '^\[kanit\] '"$ad" "$K/$ad.konsol" | sed 's/ · commit.*//' | cut -c1-170)" >> "$K/ADIMLAR.txt"
}
echo "$(date -u +%H:%M) KÂHİN ADIMLARI başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ADIMLAR.txt"
kos dv-kahin-defter 1200 npm run test:kahin-defter
kos dv-kahin-cari 1800 npm run test:kahin-cari
echo "$(date -u +%H:%M) KÂHİN ADIMLARI bitti" >> "$K/ADIMLAR.txt"
