#!/bin/bash
# KİLİT TUR 4a ölçüm koşucusu: olc.sh <çıktı adı> <ROOT> <ADIMLAR> [TZ]
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/kilit4a
export TMPDIR=/dev/shm/kilit4a-tmp
mkdir -p "$TMPDIR" "$D/out"
echo "$(date -u +%H:%M:%S) $1 başladı · yük $(cut -d' ' -f1 /proc/loadavg)" >> "$D/out/ADIMLAR.txt"
flock -s -w 3600 "$SP/olcum.lock" timeout -k 5 300 env HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ="${4:-UTC}" ROOT="$2" ADIMLAR="$3" node "$D/olc.mjs" > "$D/out/$1.out" 2>&1
rc=$?
echo "$(date -u +%H:%M:%S) $1 çıkış $rc" >> "$D/out/ADIMLAR.txt"
grep -v -e Experimental -e trace-warnings "$D/out/$1.out"
exit $rc
