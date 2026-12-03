#!/bin/bash
# Kilit paketi komşu koşusu: iki TZ sırayla (tek seferlik yük beklemesi başta).
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit-k1
cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a532fd824fd23d232 || exit 1
cat /proc/loadavg
L=$(cut -d' ' -f1 /proc/loadavg | cut -d. -f1)
if [ "$L" -ge 4 ]; then sleep 240; cat /proc/loadavg; fi
for tz in UTC Europe/Istanbul; do
  if [ "$tz" = UTC ]; then ad=kilit-komsu-utc; else ad=kilit-komsu-ist; fi
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$S/kanit flock -s -w 3600 /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/olcum.lock node tools/kanit.mjs kos $ad -- node --test --test-concurrency=2 $(cat $S/komsu-son.txt) > $S/$ad.log 2>&1
  echo "$ad çıkış $?"
done
