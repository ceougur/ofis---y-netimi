#!/bin/bash
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
O=$SP/kilit4a; K=$O/kos.sh
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a7d75abb49af3f8c6
tz=Europe/Istanbul; t=Istanbul
bash $K $W kilit4a-e2e-taban2-$t $tz 900 -- env DEPO=/dev/shm/kilit4a-taban CIKTI=$O/e2e-taban2-$t node test/e2e/senaryo-kilit4a-252.mjs > $O/z-taban2-$t.log 2>&1
bash $K $W kilit4a-e2e-kural-farki-251-$t $tz 900 -- node test/e2e/senaryo-kilit-kural-farki-251.mjs > $O/z-kf251-$t.log 2>&1
bash $K $W kilit4a-e2e-bag-izi-251-$t $tz 900 -- node test/e2e/senaryo-kilit2-bag-izi-251.mjs > $O/z-bag251-$t.log 2>&1
B="fis,kilit:2026-03-31,bak,kilit:2026-01-31,bak,kilit:2025-12-31,bak,ters:1,kilit:2025-11-30,bak,fis,bak"
for tz in UTC Europe/Istanbul; do t=${tz##*/}
  bash $O/olc.sh kabulB-eski-$t /dev/shm/kilit4a-eski "$B" $tz > /dev/null 2>&1
  bash $O/olc.sh kabulB-yeni-$t $W "$B" $tz > /dev/null 2>&1
done
echo BİTTİ
