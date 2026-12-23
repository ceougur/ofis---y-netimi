#!/bin/bash
# takim.sh <tohum> <n> [liste] — ikiz (yeni, eski), devirli (yeni, eski, 253), 253'le devredilmiş (10 Ocak) → 253/eski/yeni
K=/root/destek-ortam/dk4-supheli; Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-ad140f3668233dcb6; E=$K/eski; U=/root/destek-ortam/ana-yk/son3
T=$1; N=$2; L=${3:+,\"liste\":\"$3\"}; D=$K/tmp/t$T; C=$K/cikti; mkdir -p $D; OK='"okuma":["2027-01-05","2027-01-28","2027-03-10"]'
k() { bash $K/betik/kos.sh 295 "{\"kok\":\"$1\",\"dizin\":\"$D/$2\",\"tohum\":$T,\"n\":$N$L,\"devirli\":$3,\"son\":\"2027-03-10\",$OK,\"cikti\":\"$C/t$T-$2.json\"}"; }
( k $Y ikiz-yeni false; k $Y devir-yeni true; k $E ikiz-eski false ) > $C/t$T-a.log 2>&1 &
( k $E devir-eski true
  bash $K/betik/kos.sh 295 "{\"kok\":\"$U\",\"dizin\":\"$D/u0\",\"tohum\":$T,\"n\":$N$L,\"devirli\":true,\"son\":\"2027-01-10\",\"okuma\":[\"2027-01-05\"],\"cikti\":\"$C/t$T-u0.json\",\"yaz\":\"$D/u0.json\"}"
  for v in yeni eski u253; do cp -r $D/u0 $D/s-$v; R=$Y; [ $v = eski ] && R=$E; [ $v = u253 ] && R=$U
    bash $K/betik/kos.sh 295 "{\"kok\":\"$R\",\"dizin\":\"$D/s-$v\",\"tohum\":$T,\"n\":$N$L,\"devirli\":true,\"bas\":\"2027-01-11\",\"durum\":\"$D/u0.json\",\"son\":\"2027-03-10\",\"okuma\":[\"2027-01-11\",\"2027-01-28\",\"2027-03-10\"],\"cikti\":\"$C/t$T-s-$v.json\"}"; done ) > $C/t$T-b.log 2>&1 &
wait; cat $C/t$T-a.log $C/t$T-b.log
