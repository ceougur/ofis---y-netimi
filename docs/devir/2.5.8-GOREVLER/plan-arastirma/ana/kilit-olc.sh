#!/bin/bash
S=/tmp/claude-0/s/464153500745/scratchpad/plan258/ana
export OLCUM_PAROLA="$(head -c 18 /dev/urandom | base64 | tr -dc A-Za-z0-9)Aa1!"
export TMPDIR=$S/tmp-dog TZ=UTC
flock -x -w 600 /root/destek-ortam/olcum.lock timeout 900 node --no-warnings $S/kilit-olc.mjs /home/user/ofis---y-netimi $S/kilit-veri > $S/kilit-olc.txt 2>&1
echo "çıkış $?" >> $S/kilit-olc.txt
