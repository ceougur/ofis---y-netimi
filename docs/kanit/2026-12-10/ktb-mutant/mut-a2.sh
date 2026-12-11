#!/bin/bash
# a2 yeniden (güçlendirilmiş eşzamanlı istek testiyle). Test dosyası önce mutant kopyasına kopyalanır.
M=/dev/shm/ktb-mut; O=/root/destek-ortam/ktb/mutant
export KTB_AGAC=$M KTB_KANIT=$O/kanit
cp /home/user/ofis---y-netimi/.claude/worktrees/agent-a0d63a48de412f5ec/test/devir-ktb-sirayla-mahsup.test.mjs $M/test/devir-ktb-sirayla-mahsup.test.mjs || exit 1
python3 -I /root/destek-ortam/ktb/mut.py $M a2-iki-kez || exit 1
for tz in UTC Europe/Istanbul; do s=$(echo $tz | tr -dc 'A-Za-z' | head -c3)
  bash /root/destek-ortam/ktb/kos.sh mut-a2b-iki-kez-$s $tz test/devir-ktb-sirayla-mahsup.test.mjs > $O/a2b-iki-kez-$s.txt 2>&1
  echo "a2b $tz: $(grep -E '^\[kanit\] mut-' $O/a2b-iki-kez-$s.txt | tail -1)"
done
git -C $M checkout -- server/routes/tax.mjs test/devir-ktb-sirayla-mahsup.test.mjs
git -C $M status -s | grep -v node_modules
