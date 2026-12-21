#!/bin/bash
# 2.5.3 P1f BİRLEŞİM AĞACI (D BM-253-SORU-P1F-KARTSIZ: "TAM TEST BİRLEŞİM AĞACINDA" — P1f adayı çalışma dalının M44 birleşimini içermiyor; git merge-tree çakışmasız).
# Çalışma dalı ucu (argüman 1) + t253-p1f-aday2 (0ef61d15d) → ayrı ağaç /root/destek-ortam/ana-yk/p1f-brl'de birleşim commit'i; yerel etiket t253-p1f-brl.
# Birleşimden sonra çalışma dalında aynı birleşim yeniden yapılır ve kod bu ağaçla birebir denetlenir (git diff <bu commit> HEAD -- . ':!docs' boş olmalı).
D=/home/user/ofis---y-netimi; Y=/root/destek-ortam/ana-yk/p1f-brl; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1f/brl
WB=${1:?çalışma dalı ucu}
[ -e "$Y" ] && { echo "ağaç zaten var: $Y"; exit 1; }
git -C $D worktree add --detach $Y "$WB" || exit 1
ln -s $D/node_modules $Y/node_modules || exit 1
git -C $Y merge --no-ff --no-edit -m "2.5.3 P1f birleşim adayı: P1f (t253-p1f-aday2) çalışma dalına" -m "Co-Authored-By: Claude <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" 0ef61d15d || exit 1
git -C $D tag t253-p1f-brl "$(git -C $Y rev-parse HEAD)" || exit 1
{ date -u +%FT%TZ; echo "çalışma dalı ucu $WB"; git -C $Y log --oneline -3; git -C $Y status -s;
  echo "--- birleşim ↔ çalışma dalı (kod)"; git -C $Y diff --stat "$WB" HEAD -- . ':!docs';
  echo "--- birleşim ↔ P1f adayı (kod)"; git -C $Y diff --stat 0ef61d15d HEAD -- . ':!docs'; } > $O/agac.txt 2>&1
cat $O/agac.txt
