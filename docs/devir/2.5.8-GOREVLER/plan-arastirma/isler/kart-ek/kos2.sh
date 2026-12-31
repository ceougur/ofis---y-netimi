#!/bin/bash
D=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/kart-ek
[ "$(cut -d. -f1 /proc/loadavg)" -ge 6 ] && sleep 60
cd $D && TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout 170 node --no-warnings "$@" 2>&1 | cut -c1-900
