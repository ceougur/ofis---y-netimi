#!/bin/bash
# kos.sh <cikti> <betik> [arg...]
D=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-ad-stok
export TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1
for i in 1 2 3; do y=$(cut -d. -f1 /proc/loadavg); [ "$y" -lt 6 ] && break; sleep 60; done
o=$1; shift; echo "yük $(cut -d' ' -f1 /proc/loadavg)" > $o; timeout 150 node "$@" >> $o 2>&1; echo "çıkış $?" >> $o; cut -c1-900 $o | head -${SATIR:-70}
