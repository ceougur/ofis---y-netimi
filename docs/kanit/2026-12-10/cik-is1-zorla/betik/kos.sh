#!/bin/bash
# kullanım: kos.sh <ad> <ek argümanlar...>  — kuru eşzamanlı düzenek koşusu, çıktı scratchpad/runs/<ad>
S=/tmp/claude-0/s/464153500745/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a3244721946a282a7
ROOTDIR=${KOD:-$W}
ad=$1; shift
mkdir -p /dev/shm/cik-tmp "$S/runs"
rm -rf "$S/runs/$ad"
cd "$ROOTDIR" || exit 1
cat /proc/loadavg
TMPDIR=/dev/shm/cik-tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 EDM_TEST_KULLANICI=edmkullanici EDM_TEST_PAROLA=Gizli-Parola-1 \
  timeout -k 5 300 ${ONEK} node --disable-warning=ExperimentalWarning tools/edm-gercek.mjs --kuru --eszamanli "$@" --cikti "$S/runs/$ad" > "$S/runs/$ad.out" 2>&1
echo "exit $?"
python3 -I "$S/sure.py" "$S/runs/$ad"
