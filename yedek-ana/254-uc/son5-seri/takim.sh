#!/bin/bash
# takim.sh <tohum> <n> [liste.mjs] — ikiz; kendi devri (yeni, 4b); 2.5.3 ve 2.5.2 ile devredilmiş (10 Ocak'a kadar o sürüm) → o sürüm / 4a / yeni
K=/root/destek-ortam/ana-yk/ek-tmp/son5-seri; Y=/root/destek-ortam/ana-yk/rest-dene; B=/root/destek-ortam/ana-yk/son4b-kirmizi; A=/root/destek-ortam/dk4-supheli/eski; U=/root/destek-ortam/ana-yk/son3; W=/root/destek-ortam/ana-yk/v252
T=$1; N=$2; L=${3:+,\"liste\":\"$3\"}; D=$K/tmp/t$T; C=$K/cikti; mkdir -p $D; OK='"okuma":["2027-01-28","2027-03-10"],"son":"2027-03-10"'; S=900
k() { bash $K/kos.sh $S "{\"kok\":\"$1\",\"dizin\":\"$D/$2\",\"tohum\":$T,\"n\":$N$L,\"devirli\":$3,$OK,\"cikti\":\"$C/t$T-$2.json\"}"; }
eski() { # <harf> <ağaç>
  bash $K/kos.sh $S "{\"kok\":\"$2\",\"dizin\":\"$D/$1-0\",\"tohum\":$T,\"n\":$N$L,\"devirli\":true,\"son\":\"2027-01-10\",\"okuma\":[],\"cikti\":\"$C/t$T-$1-0.json\",\"yaz\":\"$D/$1-0.json\"}"
  for v in yeni 4a kendi; do cp -r $D/$1-0 $D/$1-$v; R=$Y; [ $v = 4a ] && R=$A; [ $v = kendi ] && R=$2
    bash $K/kos.sh $S "{\"kok\":\"$R\",\"dizin\":\"$D/$1-$v\",\"tohum\":$T,\"n\":$N$L,\"devirli\":true,\"bas\":\"2027-01-11\",\"durum\":\"$D/$1-0.json\",$OK,\"cikti\":\"$C/t$T-$1-$v.json\"}"; done; }
( k $Y ikiz false; k $Y devir-yeni true; k $B devir-4b true ) > $C/t$T-a.log 2>&1 &
eski u $U > $C/t$T-u.log 2>&1 &
eski w $W > $C/t$T-w.log 2>&1 &
wait; cat $C/t$T-a.log $C/t$T-u.log $C/t$T-w.log | cut -c1-400; echo "tohum $T bitti $(date -u +%H:%M:%S)"
