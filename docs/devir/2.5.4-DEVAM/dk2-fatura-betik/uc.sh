#!/bin/bash
# uc.sh <betik adı>: yeni, eski, 2.5.3 sırayla (tek yer)
B=/root/destek-ortam/dk2-fatura; export TMPDIR=$B/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
for a in yeni:/home/user/ofis---y-netimi/.claude/worktrees/agent-a5aafe7053240823e eski:$B/eski v253:/root/destek-ortam/ana-yk/son3; do
  AGAC=${a#*:} timeout -k 5 100 node --no-warnings $B/betik/$1.mjs > $B/$1-${a%%:*}.txt 2>&1; echo "$1 ${a%%:*} çıkış $?"
done
