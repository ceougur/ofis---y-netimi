#!/bin/bash
# Kullanım: surucu.sh <kök> <etiket> <TZ> <cikti kökü> [senaryo listesi dosyası] — tek TZ
KOK="$1"; ET="$2"; TZ1="$3"; OUT="$4"
NB=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
LISTE="${5:-$NB/c6on/betik/senaryolar81.txt}"
SEN=$(cat "$LISTE")
mkdir -p "$OUT" /dev/shm/c6on-x/veri
cd "$KOK" || exit 1
HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$NB/c6on/kanit flock -s -w 3600 $NB/olcum.lock \
  node tools/kanit.mjs kos "c6on-$ET" -- node test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$SEN" --tz "$TZ1" --cikti "$OUT" --veri /dev/shm/c6on-x/veri/$ET --paralel 2 > "$OUT.konsol.txt" 2>&1
echo "cikis $?" >> "$OUT.konsol.txt"
