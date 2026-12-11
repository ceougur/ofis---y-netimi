#!/bin/bash
# NY parçası (≤ ~30 dk): yeni kodun üç e2e'si + eski kod kırmızıları + mutasyonlar (America/New_York). Her koşu kendi kanit kaydında.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a7d92c4a2743f87d9
cd $W || exit 1
TZN=America/New_York
mkdir -p $S/d5t2/ekran-ny $S/d5t2/ekran-v251-ny $S/d5t2/ekran-eski-ny $S/d5t2/ekran-devirsiz-ny
EKRAN_DIR=$S/d5t2/ekran-ny bash $S/d5t2/kos.sh d5t2-e2e-yenile-ny $TZN 900 node test/e2e/senaryo-d5t2-yenile.mjs > /dev/null; echo "yenile-ny $?"
D5_V251=/dev/shm/d5t2-v251 EKRAN_DIR=$S/d5t2/ekran-v251-ny bash $S/d5t2/kos.sh d5t2-e2e-v251-ny $TZN 900 node test/e2e/senaryo-d5t2-v251.mjs > /dev/null; echo "v251-ny $?"
ESKI=/dev/shm/d5t2-eski EKRAN_DIR=$S/d5t2/ekran-devirsiz-ny bash $S/d5t2/kos.sh d5t2-e2e-devirsiz-ny $TZN 900 node test/e2e/senaryo-d5t2-devirsiz.mjs > /dev/null; echo "devirsiz-ny $?"
DEPO=/dev/shm/d5t2-eski EKRAN_DIR=$S/d5t2/ekran-eski-ny bash $S/d5t2/kos.sh d5t2-e2e-yenile-eski-ny $TZN 900 node test/e2e/senaryo-d5t2-yenile.mjs > /dev/null; echo "yenile-eski-ny $?"
DEPO=/dev/shm/d5t2-eski D5_V251=/dev/shm/d5t2-v251 EKRAN_DIR=$S/d5t2/ekran-eski-ny bash $S/d5t2/kos.sh d5t2-e2e-v251-eski-ny $TZN 900 node test/e2e/senaryo-d5t2-v251.mjs > /dev/null; echo "v251-eski-ny $?"
rm -f $S/d5t2/mut-ny.txt
bash $S/d5t2/mutkos.sh $TZN ny M1 M2 M3 M4a M4b M5 M6 M8
echo zincir-bitti
