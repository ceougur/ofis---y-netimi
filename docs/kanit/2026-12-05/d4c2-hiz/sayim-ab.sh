#!/bin/bash
# D4c TUR 2 — sayım A/B (flock -x içinde çağrılır). İki TZ.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
A=/dev/shm/d4c2-ab
rm -rf $A && mkdir -p $A || exit 1
for n in canli yedek; do
  cp $S/ana-kabul/temiz-100k/data/destekofis.sqlite $A/$n.sqlite || exit 1
  [ -f $S/ana-kabul/temiz-100k/data/destekofis.sqlite-wal ] && cp $S/ana-kabul/temiz-100k/data/destekofis.sqlite-wal $A/$n.sqlite-wal
done
for TZV in UTC Europe/Istanbul; do
  echo "=== $TZV · $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg)"
  TZ=$TZV timeout -k 5 1200 node --disable-warning=ExperimentalWarning $S/d4c2/sayim-ab.mjs /dev/shm/d4c2-eski/kod /home/user/ofis---y-netimi/.claude/worktrees/agent-ae0fbd09519f579f8 $A/canli.sqlite $A/yedek.sqlite
  echo "çıkış $? · sonda yük $(cut -d' ' -f1-3 /proc/loadavg)"
done
rm -rf $A
