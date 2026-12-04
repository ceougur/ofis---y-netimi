#!/bin/bash
# D4a TUR 10 — dar koşu: verilen test dosyaları, verilen kökte, iki TZ. Kullanım: bash dar.sh <ad> <kök> <dosya...>
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
AD=$1; R=$2; shift 2
cd $R || exit 1
mkdir -p $S/d4a10/dar
for TZV in UTC Europe/Istanbul; do
  TZE=$(echo $TZV | tr '/' '-')
  TZ=$TZV HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/d4a10-tmp KANIT_DIR=$S/d4a10/dar/kanit timeout -k 5 1800 bash $S/d4a10/betik/yuk-bekle.sh timeout -k 5 1500 node /home/user/ofis---y-netimi/.claude/worktrees/agent-af7a8d8caebf7f60c/tools/kanit.mjs kos d4a10-$AD-$TZE -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "$@" > $S/d4a10/dar/$AD-$TZE.txt 2>&1
  echo "$AD $TZV çıkış $?"
  grep -E "^# (tests|pass|fail|cancelled)" $S/d4a10/dar/$AD-$TZE.txt | tr '\n' ' '; echo
  grep -E "^\s*not ok" $S/d4a10/dar/$AD-$TZE.txt | head -5
done
