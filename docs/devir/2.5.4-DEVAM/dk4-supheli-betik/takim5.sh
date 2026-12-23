#!/bin/bash
K=/root/destek-ortam/dk4-supheli; Y=/home/user/ofis---y-netimi/.claude/worktrees/agent-ad140f3668233dcb6; U=/root/destek-ortam/ana-yk/son3
D=$K/tmp/t103; C=$K/cikti; mkdir -p $D; L="\"liste\":\"$K/betik/liste3.mjs\",\"tohum\":0,\"n\":0"
KIL='"kilit":{"2027-02-12":"2026-12-31","2027-02-14":"2027-01-31"},"son":"2027-03-10","okuma":["2027-02-02","2027-02-12","2027-03-10"]'
bash $K/betik/kos.sh 295 "{\"kok\":\"$U\",\"dizin\":\"$D/u0\",$L,\"devirli\":true,\"son\":\"2027-02-01\",\"kilit\":{\"2027-02-01\":\"2027-01-31\"},\"okuma\":[\"2027-02-01\"],\"cikti\":\"$C/t103-u0.json\",\"yaz\":\"$D/u0.json\"}"
for v in yeni eski u253 oneri2; do cp -r $D/u0 $D/s-$v; R=$Y; [ $v = eski ] && R=$K/eski; [ $v = u253 ] && R=$U; [ $v = oneri2 ] && R=$K/oneri2
  bash $K/betik/kos.sh 295 "{\"kok\":\"$R\",\"dizin\":\"$D/s-$v\",$L,\"devirli\":true,\"bas\":\"2027-02-02\",\"durum\":\"$D/u0.json\",$KIL,\"cikti\":\"$C/t103-s-$v.json\"}"; done
bash $K/betik/kos.sh 295 "{\"kok\":\"$Y\",\"dizin\":\"$D/ikiz\",$L,\"devirli\":false,\"kilit\":{\"2027-02-01\":\"2027-01-31\"},\"son\":\"2027-03-10\",\"okuma\":[\"2027-02-02\",\"2027-02-12\",\"2027-03-10\"],\"cikti\":\"$C/t103-ikiz.json\"}"
