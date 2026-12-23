#!/bin/bash
# takim2.sh <tohum> <n> — KİLİT serisi ve İKİNCİ YIL serisi (tohum+1)
K=/root/destek-ortam/dk4-supheli; Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-ad140f3668233dcb6; E=$K/eski; U=/root/destek-ortam/ana-yk/son3
T=$1; N=$2; T2=$((T+1)); D=$K/tmp; C=$K/cikti
KIL='"kilit":{"2027-02-01":"2027-01-31","2027-02-12":"2026-12-31","2027-02-14":"2027-01-31"},"son":"2027-03-10","okuma":["2027-02-01","2027-02-12","2027-03-10"]'
kl() { bash $K/betik/kos.sh 295 "{\"kok\":\"$1\",\"dizin\":\"$D/t$T/$2\",\"tohum\":$T,\"n\":$N,\"devirli\":$3,$KIL,\"cikti\":\"$C/t$T-$2.json\"}"; }
iy() { bash $K/betik/kos.sh 295 "{\"kok\":\"$1\",\"dizin\":\"$D/t$T2/$2\",\"tohum\":$T2,\"n\":$N,\"yil2\":true,\"devirli\":$3,\"son\":\"2028-01-28\",\"okuma\":[\"2027-12-15\",\"2028-01-05\",\"2028-01-28\"]$4,\"cikti\":\"$C/t$T2-$2.json\"}"; }
mkdir -p $D/t$T $D/t$T2
( kl $Y ikiz-yeni false; kl $Y devir-yeni true; kl $E devir-eski true
  bash $K/betik/kos.sh 295 "{\"kok\":\"$U\",\"dizin\":\"$D/t$T/u0\",\"tohum\":$T,\"n\":$N,\"devirli\":true,\"son\":\"2027-02-01\",\"kilit\":{\"2027-02-01\":\"2027-01-31\"},\"okuma\":[\"2027-02-01\"],\"cikti\":\"$C/t$T-u0.json\",\"yaz\":\"$D/t$T/u0.json\"}"
  for v in yeni eski; do cp -r $D/t$T/u0 $D/t$T/s-$v; R=$Y; [ $v = eski ] && R=$E
    bash $K/betik/kos.sh 295 "{\"kok\":\"$R\",\"dizin\":\"$D/t$T/s-$v\",\"tohum\":$T,\"n\":$N,\"devirli\":true,\"bas\":\"2027-02-02\",\"durum\":\"$D/t$T/u0.json\",\"kilit\":{\"2027-02-12\":\"2026-12-31\",\"2027-02-14\":\"2027-01-31\"},\"son\":\"2027-03-10\",\"okuma\":[\"2027-02-02\",\"2027-02-12\",\"2027-03-10\"],\"cikti\":\"$C/t$T-s-$v.json\"}"; done ) > $C/t$T-a.log 2>&1 &
( iy $Y ikiz-yeni false; iy $Y devir-yeni true ',"bitis":["yenile","yenile","gerial"]'; iy $E devir-eski true ) > $C/t$T2-b.log 2>&1 &
wait; cat $C/t$T-a.log $C/t$T2-b.log
