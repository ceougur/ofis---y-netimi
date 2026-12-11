#!/bin/bash
# Kâhin karşılaştırması (iş 5): test:kahin-cari ve test:kahin-defter — yeni kod ve taban (ayrı kopya). Çıktılar kanıt klasörüne, çıkış kodları sona.
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
E=/dev/shm/bkt3-k/eski
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3/kanit/2026-12-04
export HUKUK_LICENSE_URL=http://127.0.0.1:9
for k in cari defter; do
  for side in yeni eski; do
    if [ "$side" = yeni ]; then d=$W; else d=$E; fi
    cd "$d" || exit 1
    timeout -k 5 1700 node --disable-warning=ExperimentalWarning test/bagimsiz/$k/kos.mjs > "$K/bkt3-kahin-$k-$side.log" 2>&1
    echo "kahin $k $side çıkış $?"
  done
done
