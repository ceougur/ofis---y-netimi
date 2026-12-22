#!/bin/bash
# P345d değişen alan koşusu: her parça × TZ ayrı kanıt kaydı
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-ab17f691fd5d39b8c
cd $W || exit 1
for tz in UTC Europe/Istanbul; do
  tzn=${tz//\//-}
  for p in alan-p00 alan-p01 alan-p02 alan-p03; do
    TZ=$tz TMPDIR=/root/destek-ortam/p345d/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/p345d/kanit timeout -k 5 1700 bash /root/destek-ortam/yuk-kilit.sh node tools/kanit.mjs kos p345d-alan-$tzn-${p#alan-} -- node --test $(cat /root/destek-ortam/p345d/$p) > /root/destek-ortam/p345d/kanit/p345d-alan-$tzn-${p#alan-}.out 2>&1
    echo "$tzn $p $?"
  done
done
