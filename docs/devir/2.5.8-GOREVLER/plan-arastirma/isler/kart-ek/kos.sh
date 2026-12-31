#!/bin/bash
# kos.sh <betik> <ağaç> [süzgeç]
D=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-ek
while [ "$(cut -d. -f1 /proc/loadavg)" -ge 6 ]; do sleep 30; done
cd $D && TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 150 node --no-warnings "$1" "$2" $3 2>&1 | cut -c1-900
