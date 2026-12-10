#!/bin/bash
# dört kâhin koşusu sırayla (sen/taban × UTC/İstanbul), yük kilidiyle
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a3ca6cf092180ad48
for Z in UTC Europe/Istanbul; do
  bash /root/destek-ortam/yuk-kilit.sh bash /root/destek-ortam/g1/bin/kahin.sh sen "$W" "$Z"
  bash /root/destek-ortam/yuk-kilit.sh bash /root/destek-ortam/g1/bin/kahin.sh taban /root/destek-ortam/g1/eski "$Z"
done
echo bitti $(date -u +%H:%M:%S)
