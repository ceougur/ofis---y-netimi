#!/bin/bash
# SON KOD — zincir A: komşular iki TZ.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit-k1
L=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/olcum.lock
cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a532fd824fd23d232 || exit 1
for tz in UTC Europe/Istanbul; do
  if [ "$tz" = UTC ]; then ad=kilit-son-komsu-utc; else ad=kilit-son-komsu-ist; fi
  cat /proc/loadavg
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$S/kanit timeout -k 5 3500 flock -s -w 3600 $L node tools/kanit.mjs kos $ad -- node --test --test-concurrency=2 $(cat $S/komsu-son.txt) > $S/$ad.log 2>&1
  echo "$ad çıkış $?"
done
