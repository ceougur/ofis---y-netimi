#!/bin/bash
# D4c TUR 2 — mutasyon koşusu (ayrı kopya /dev/shm/d4c2-tam; iki TZ). yuk-kilit.sh içinden çağrılır.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
echo "kilit alındı $(date -u +%H:%M:%S) yük $(cat /proc/loadavg)"
cat /dev/shm/d4c2-tam/.git | head -1
for TZV in UTC Europe/Istanbul; do
  python3 -I $S/d4c2/mut.py /dev/shm/d4c2-tam $TZV $S/d4c2/mut "$@"
done
echo "bitti $(date -u +%H:%M:%S) yük $(cat /proc/loadavg)"
