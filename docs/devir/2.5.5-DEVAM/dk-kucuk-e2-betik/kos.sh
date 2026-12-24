#!/bin/bash
# kos.sh <betik> <sn>
K=/root/destek-ortam/dk-kucuk-e2
cd /home/user/ofis---y-netimi/.claude/worktrees/agent-ab2c23ac32181d9f8 || exit 1
ln -sfn /home/user/ofis---y-netimi/node_modules $K/node_modules
HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$K/tmp ONCELIK=4 YER_BEKLE=7000 LANG=tr_TR.UTF-8 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${2:-300} node --disable-warning=ExperimentalWarning $K/$1.mjs > $K/$1.log 2>&1
c=$?; echo "CIKIS $c" >> $K/$1.log; exit $c
