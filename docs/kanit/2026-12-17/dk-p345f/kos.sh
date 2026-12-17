#!/bin/bash
# dk-p345f — kullanım: kos.sh <betik.mjs> <önek> <f|d|e|v252 ...> ; ortam: SADECE, IKINCI, TZLER ("utc ist")
D=/root/destek-ortam/dk-p345f; W=/home/user/ofis---y-netimi/.claude/worktrees/agent-acc8a58ef0366a82b
B=$W/docs/kanit/2026-12-17/dk-p345f/$1; on=$2; shift 2
mkdir -p $D/out
for v in "$@"; do
  R=$W; [ $v = d ] && R=$D/d; [ $v = e ] && R=$D/e; [ $v = v252 ] && R=$D/v252
  for z in ${TZLER:-utc ist}; do
    TZN=UTC; [ $z = ist ] && TZN=Europe/Istanbul
    ( cd $D && ROOT=$R TZ=$TZN TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1700 node $B > $D/out/$on-$v-$z.json 2> $D/out/$on-$v-$z.err; echo "$on $v $z çıkış $? $(date -u +%H:%M)" >> $D/out/durum.txt )
  done
done
