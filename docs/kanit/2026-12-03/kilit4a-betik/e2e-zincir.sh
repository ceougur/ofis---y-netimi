#!/bin/bash
# KİLİT TUR 4a — ekran senaryoları (her biri ~1 dk): yeni senaryo İstanbul + taban (iki TZ); mevcut iki kilit senaryosu yeni kodda iki TZ.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/kilit4a/kos.sh
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a7d75abb49af3f8c6
O=$SP/kilit4a
bash $K $W kilit4a-e2e-yeni-Istanbul Europe/Istanbul 900 -- env CIKTI=$O/e2e-yeni-Istanbul node test/e2e/senaryo-kilit4a-252.mjs > $O/z-yeni-ist.log 2>&1
for tz in UTC Europe/Istanbul; do
  t=${tz##*/}
  bash $K $W kilit4a-e2e-taban-$t $tz 900 -- env DEPO=/dev/shm/kilit4a-taban CIKTI=$O/e2e-taban-$t node test/e2e/senaryo-kilit4a-252.mjs > $O/z-taban-$t.log 2>&1
  bash $K $W kilit4a-e2e-kural-farki-251-$t $tz 900 -- node test/e2e/senaryo-kilit-kural-farki-251.mjs > $O/z-kf251-$t.log 2>&1
  bash $K $W kilit4a-e2e-bag-izi-251-$t $tz 900 -- node test/e2e/senaryo-kilit2-bag-izi-251.mjs > $O/z-bag251-$t.log 2>&1
done
echo BİTTİ
