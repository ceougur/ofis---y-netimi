#!/bin/bash
# Kullanım: kos.sh <ad> <TZ> <sn> <komut...>  (worktree kökünden; DEPO / EKRAN_DIR dışarıdan verilebilir)
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
ad=$1; tz=$2; sn=$3; shift 3
mkdir -p /dev/shm/d5t2-tmp $S/d5t2/kanit
cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a7d92c4a2743f87d9 || exit 1
TMPDIR=/dev/shm/d5t2-tmp TZ=$tz LANG=tr_TR.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$S/pw-1194 KANIT_DIR=$S/d5t2/kanit \
  timeout -k 5 $sn bash $S/yuk-kilit.sh node tools/kanit.mjs kos "$ad" -- "$@" > $S/d5t2/$ad.log 2>&1
rc=$?
echo "rc=$rc"
exit $rc
