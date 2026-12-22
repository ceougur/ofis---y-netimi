#!/bin/bash
# kos.sh <eski|yeni> <betik> <sn> <cikti-adi>
B=/root/destek-ortam/dk-d1b
if [ "$1" = eski ]; then export ROOT=$B/eski; else export ROOT=/home/user/ofis---y-netimi/.claude/worktrees/agent-a5d9c946418faf5e5; fi
export TMPDIR=$B/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 OUT=$B/cikti/$4.json
cd "$B/betik" && bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$3" node --no-warnings "$2" > "$B/cikti/$4.log" 2>&1; echo "$4 cikis $?"; tail -c 600 "$B/cikti/$4.log"
