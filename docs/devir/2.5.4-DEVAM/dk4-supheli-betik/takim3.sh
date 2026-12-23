#!/bin/bash
# H listesi (liste2): ikiz, devirli eski/yeni/öneri, 2.5.3 devri → 253/eski/yeni/öneri (+ yeni'de Devri Yenile); sonra t1 öneri
K=/root/destek-ortam/dk4-supheli; Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-ad140f3668233dcb6; E=$K/eski; U=/root/destek-ortam/ana-yk/son3; N=$K/oneri
D=$K/tmp/t102; C=$K/cikti; mkdir -p $D; L="\"liste\":\"$K/betik/liste2.mjs\",\"tohum\":0,\"n\":0"; OK='"okuma":["2027-01-28","2027-03-10"],"son":"2027-03-10"'
r() { bash $K/betik/kos.sh 295 "{\"kok\":\"$1\",\"dizin\":\"$D/$2\",$L,\"devirli\":$3,$OK,\"cikti\":\"$C/t102-$2.json\"$4}"; }
r $Y ikiz-yeni false; r $Y devir-yeni true; r $E devir-eski true; r $N devir-oneri true
bash $K/betik/kos.sh 295 "{\"kok\":\"$U\",\"dizin\":\"$D/u0\",$L,\"devirli\":true,\"son\":\"2027-01-10\",\"okuma\":[],\"cikti\":\"$C/t102-u0.json\",\"yaz\":\"$D/u0.json\"}"
for v in yeni eski u253 oneri; do cp -r $D/u0 $D/s-$v; R=$Y; X=; [ $v = eski ] && R=$E; [ $v = u253 ] && R=$U; [ $v = oneri ] && R=$N; [ $v = yeni ] && X=',"bitis":["yenile"]'
  r $R s-$v true ",\"bas\":\"2027-01-11\",\"durum\":\"$D/u0.json\"$X"; done
D=$K/tmp/t1; L='"tohum":1,"n":75'
bash $K/betik/kos.sh 295 "{\"kok\":\"$N\",\"dizin\":\"$D/devir-oneri\",$L,\"devirli\":true,$OK,\"cikti\":\"$C/t1-devir-oneri.json\"}"
cp -r $D/u0 $D/s-oneri; bash $K/betik/kos.sh 295 "{\"kok\":\"$N\",\"dizin\":\"$D/s-oneri\",$L,\"devirli\":true,\"bas\":\"2027-01-11\",\"durum\":\"$D/u0.json\",$OK,\"cikti\":\"$C/t1-s-oneri.json\"}"
