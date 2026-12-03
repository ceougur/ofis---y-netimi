#!/bin/bash
# KİLİT TUR 4a test koşucusu: kos.sh <kod kökü> <kayıt adı> <TZ> <süre sn> -- <komut...>
# Kayıt: tools/kanit.mjs kos (KANIT_DIR = not defteri klasörü), ölçüm kilidi paylaşımlı (flock -s -w 3600), timeout içeride.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/kilit4a
ROOT=$1; NAME=$2; TZV=$3; SECS=$4; shift 5
export TMPDIR=/dev/shm/kilit4a-tmp
mkdir -p "$TMPDIR" "$D/kanit"
echo "$(date -u +%H:%M:%S) $NAME ($ROOT, TZ=$TZV) başladı · yük $(cut -d' ' -f1 /proc/loadavg)" >> "$D/kanit/ADIMLAR.txt"
cd "$ROOT" || exit 9
flock -s -w 3600 "$SP/olcum.lock" timeout -k 5 "$SECS" env HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR="$D/kanit" TZ="$TZV" PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 node /home/user/ofis---y-netimi/.claude/worktrees/agent-a7d75abb49af3f8c6/tools/kanit.mjs kos "$NAME" -- "$@"
rc=$?
echo "$(date -u +%H:%M:%S) $NAME çıkış $rc" >> "$D/kanit/ADIMLAR.txt"
exit $rc
