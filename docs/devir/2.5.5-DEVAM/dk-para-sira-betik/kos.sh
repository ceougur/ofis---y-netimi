#!/bin/bash
# kos.sh <sn> <cikti> <betik...>
sn=$1; cikti=$2; shift 2
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-af99ec42e7037c20b; export YENI AGAC=${AGAC:-$YENI}
HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/dk-para-sira/tmp ONCELIK=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 $sn node "$@" > $cikti 2>&1
echo "CIKIS $?" >> $cikti
