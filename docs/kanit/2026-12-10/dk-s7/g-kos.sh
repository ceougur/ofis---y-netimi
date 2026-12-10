#!/bin/bash
# dk-s7 (g) sürücüsü: her fikstür × (kendi kilidi, 2026-06-30, 2026-12-31)
cd /home/user/ofis---y-netimi/.claude/worktrees/agent-a1a9c2810013d71d2
export TMPDIR=/root/destek-ortam/dk-s7/tmp ROOT=${ROOT:-$PWD}
B=$PWD/docs/kanit/2026-12-10/dk-s7/g-tara.mjs
for f in $(find test/fixtures -name "destekofis.sqlite.gz" -o -name "*-kilit*.sqlite.gz" -o -name "v249-251.sqlite.gz" -o -name "001.sqlite.gz" | grep -v gonderim | sort); do
  for k in "" 2026-06-30 2026-12-31; do
    bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 300 node --disable-warning=ExperimentalWarning $B $f $k || echo "{\"veri\":\"$f\",\"kilit\":\"$k\",\"cikis\":$?}"
  done
done
