#!/bin/bash
# BKT-3 birim testi: yeni (çalışma ağacı) ve taban (ayrı kopya /dev/shm/bkt3-k/eski) × iki saat dilimi. Kullanım: run-birim.sh <test dosyası (göreli)> [ad önek]
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
E=/dev/shm/bkt3-k/eski
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3/kanit
F=${1:-test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs}
N=${2:-bkt3-birim}
SIDES=${SIDES:-"yeni eski"}
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K
for tz in UTC Europe/Istanbul; do
  t=${tz//\//_}
  for side in $SIDES; do
    if [ "$side" = yeni ]; then d=$W; else d=$E; fi
    cd "$d" || exit 1
    TZ=$tz node "$W/tools/kanit.mjs" kos "$N-$side-$t" -- node --test "$F"
    echo "$side $tz çıkış $?"
  done
done
