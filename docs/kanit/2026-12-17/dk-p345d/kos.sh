#!/bin/bash
# kullanım: kos.sh <senaryo-n> [önek]
D=/root/destek-ortam/dk-p345d; W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a5a7d29fc55592d01
s=$1; on=${2:-$1}
for v in yeni eski; do
  R=$W; [ $v = eski ] && R=$D/eski
  for z in utc ist; do
    TZN=UTC; [ $z = ist ] && TZN=Europe/Istanbul
    ( cd $D && ROOT=$R TZ=$TZN TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 600 node $D/$s.mjs > $D/out/$on-$v-$z.json 2> $D/out/$on-$v-$z.err; echo "$on $v $z çıkış $?" >> $D/out/durum.txt )
  done
done
