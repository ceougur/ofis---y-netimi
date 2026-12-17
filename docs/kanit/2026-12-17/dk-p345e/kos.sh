#!/bin/bash
# kullanım: kos.sh <betik.mjs> <önek> [yeni|eski|v252 ...] — iki TZ
D=/root/destek-ortam/dk-p345e; W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a30d4c35e70a90650
B=$W/docs/kanit/2026-12-17/dk-p345e/$1; on=$2; shift 2
mkdir -p $D/out
for v in "${@:-yeni eski}"; do
  R=$W; [ $v = eski ] && R=$D/eski; [ $v = v252 ] && R=$D/v252
  for z in utc ist; do
    TZN=UTC; [ $z = ist ] && TZN=Europe/Istanbul
    ( cd $D && ROOT=$R TZ=$TZN TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1500 node $B > $D/out/$on-$v-$z.json 2> $D/out/$on-$v-$z.err; echo "$on $v $z çıkış $? $(date -u +%H:%M)" >> $D/out/durum.txt )
  done
done
