#!/bin/bash
# Ç6-ÖN komşu testleri — BİR PARÇA, BİR TZ (≤ 30 dk; kanıt hemen). Kullanım: komsu.sh <parça A|B|C> <TZ>
NB=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a57f09e6227608379
PARCA=$1; Z=$2; E=${Z##*/}
LISTE=$(cat $NB/c6on/komsu-$PARCA.txt | tr '\n' ' ')
cd $W || exit 1
python3 -I -c "import sys; sys.exit(0 if float(open('/proc/loadavg').read().split()[0]) <= 4 else 1)" || sleep 120
TZ=$Z HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$NB/c6on/kanit timeout -k 5 1800 flock -s -w 3600 $NB/olcum.lock \
  node tools/kanit.mjs kos c6on-komsu-$PARCA-$E -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $LISTE 2>&1 | grep "^\[kanit\]"
