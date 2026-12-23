#!/bin/bash
# son.sh <tohum> <n> [liste.mjs] — takim.sh'in saklı ara hâllerinden (u-0, w-0) ve sıfırdan, YALNIZ son kodla: devir-son, u-son, w-son
K=/root/destek-ortam/ana-yk/ek-tmp/son5-seri; Y=/root/destek-ortam/ana-yk/rest-dene
T=$1; N=$2; L=${3:+,\"liste\":\"$3\"}; D=$K/tmp/t$T; C=$K/cikti; OK='"okuma":["2027-01-28","2027-03-10"],"son":"2027-03-10"'; S=900
bash $K/kos.sh $S "{\"kok\":\"$Y\",\"dizin\":\"$D/devir-son\",\"tohum\":$T,\"n\":$N$L,\"devirli\":true,$OK,\"cikti\":\"$C/t$T-devir-son.json\"}" > $C/son-$T-a.log 2>&1 &
for h in u w; do ( cp -r $D/$h-0 $D/$h-son; bash $K/kos.sh $S "{\"kok\":\"$Y\",\"dizin\":\"$D/$h-son\",\"tohum\":$T,\"n\":$N$L,\"devirli\":true,\"bas\":\"2027-01-11\",\"durum\":\"$D/$h-0.json\",$OK,\"cikti\":\"$C/t$T-$h-son.json\"}" ) > $C/son-$T-$h.log 2>&1 & done
wait; tail -qn 1 $C/son-$T-a.log $C/son-$T-u.log $C/son-$T-w.log | tr '\n' ' '; echo "tohum $T son $(date -u +%H:%M:%S)"
