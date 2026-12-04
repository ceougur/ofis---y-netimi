#!/bin/bash
# BKT-3 e2e: run-e2e.sh <parça> <TZ listesi> <yeni|eski|ikisi> <senaryo>...
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
E=/dev/shm/bkt3-k/eski
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3/kanit
P=$1; TZS=$2; SIDE=$3; shift 3
export HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$K PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 LANG=tr_TR.UTF-8
cd "$W" || exit 1
for f in "$@"; do
  b=$(basename "$f" .mjs)
  for tz in $TZS; do
    t=${tz//\//_}
    for side in yeni eski; do
      [ "$SIDE" = ikisi ] || [ "$SIDE" = "$side" ] || continue
      if [ "$side" = eski ]; then dep=$E; else dep=""; fi
      DEPO=$dep EKRAN_DIR=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3/ekran/$b-$side-$t TZ=$tz \
        timeout -k 5 900 node tools/kanit.mjs kos "bkt3-$P-$b-$side-$t" -- node "$f"
      echo "$b $side $tz çıkış $?"
    done
  done
done
