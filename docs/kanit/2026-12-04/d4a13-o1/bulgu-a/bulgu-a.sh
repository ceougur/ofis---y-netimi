#!/bin/bash
# YENİ BULGU sondası: sınıf (a) dosyasında Kural Farkı fişi + devir kuru koşusu — taban (eski) ve bu tur (yeni), iki TZ.
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/d4a13/o1
cd $K || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/d4a13-tmp
for tz in UTC Europe/Istanbul; do
  n=${tz//\//-}
  for r in eski yeni; do
    if [ $r = eski ]; then R=/dev/shm/d4a13-eski; else R=/home/user/ofis---y-netimi/.claude/worktrees/agent-a507ce995fd66ff2e; fi
    TZ=$tz ROOT=$R SRC=$K/v249-251.sqlite timeout -k 5 300 node devir-a-bulgu.mjs > bulgu-a-$n-$r.out 2>/dev/null
    echo "$n $r çıkış $?"
  done
done
