#!/bin/bash
B=/root/destek-ortam/dk2-fatura; export TMPDIR=$B/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
for a in yeni:/home/user/ofis---y-netimi/.claude/worktrees/agent-a5aafe7053240823e eski:$B/eski; do AD=${a%%:*} AGAC=${a#*:} timeout -k 5 150 node --no-warnings $B/betik/u-ekran.mjs > $B/u-${a%%:*}.txt 2>&1; echo "u ${a%%:*} çıkış $?"; done
