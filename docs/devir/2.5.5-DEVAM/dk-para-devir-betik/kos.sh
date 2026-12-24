#!/bin/bash
# kos.sh <ad> <sn> <betik> <yeni|eski> [ek...]
D=/root/destek-ortam/dk-para-devir
Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-a472f06d27bf57164
case "$4" in yeni) K=$Y ;; eski) K=$D/eski ;; esac
cd "$K" || exit 1
HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$D/tmp ONCELIK=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$2" node "$D/$3" "$K" "${@:5}" > "$D/$1.log" 2>&1
echo "cikis $?" >> "$D/$1.log"
