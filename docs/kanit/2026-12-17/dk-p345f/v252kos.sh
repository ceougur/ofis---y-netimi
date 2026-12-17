#!/bin/bash
# dk-p345f — v2.5.2 ile devredilmiş GERÇEK dosya (v252a, ROOT=v2.5.2 kopyası) → v252b f / d / e, iki TZ
D=/root/destek-ortam/dk-p345f; K=/home/user/ofis---y-netimi/.claude/worktrees/agent-acc8a58ef0366a82b/docs/kanit/2026-12-17/dk-p345f
mkdir -p $D/out
cd $D
for z in utc ist; do
  TZN=UTC; [ $z = ist ] && TZN=Europe/Istanbul
  ROOT=$D/v252 TZ=$TZN TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node $K/v252a.mjs > $D/out/v252a-$z.json 2> $D/out/v252a-$z.err; echo "v252a $z çıkış $? $(date -u +%H:%M)" >> $D/out/durum.txt
  for v in f d e; do
    R=/home/user/ofis---y-netimi/.claude/worktrees/agent-acc8a58ef0366a82b; [ $v = d ] && R=$D/d; [ $v = e ] && R=$D/e
    ROOT=$R KAYNAK=$D/out/v252a-$z.json TZ=$TZN TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node $K/v252b.mjs > $D/out/v252b-$v-$z.json 2> $D/out/v252b-$v-$z.err; echo "v252b $v $z çıkış $? $(date -u +%H:%M)" >> $D/out/durum.txt
  done
done
