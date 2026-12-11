#!/bin/bash
# dk-son (a): devirsiz dosyanın sayıları t252-s7-oncesi ↔ t252-b2 — c / f / g betiklerinin DEVİRSİZ kolları eski kodda (oncesi kopyası) koşulur, b2 çıktısıyla karşılaştırılır.
# $1 = eski kopya kökü, $2 = çıktı klasörü, $3 = etiket.
K="$1"; O="$2"; E="$3"; B=/home/user/ofis---y-netimi/.claude/worktrees/agent-aaebf7b4992318192/docs/kanit/2026-12-10/dk-son
for s in c-arsiv-iade f-iade-ayirt g-supheli-vade; do
  ROOT_KOD="$K" TZ=Europe/Istanbul TMPDIR=/root/destek-ortam/dk-son/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node "$B/$s.mjs" > "$O/$s-$E-Europe-Istanbul.json" 2> "/root/destek-ortam/dk-son/$s-$E.err"
  echo "$s exit $?" >> "$O/a-$E-ozet.txt"
done
echo BITTI >> "$O/a-$E-ozet.txt"
