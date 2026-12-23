#!/bin/bash
K=/root/destek-ortam/dk4-supheli; N=$K/oneri2; C=$K/cikti; OK='"okuma":["2027-01-28","2027-03-10"],"son":"2027-03-10"'
L="\"liste\":\"$K/betik/liste2.mjs\",\"tohum\":0,\"n\":0"; D=$K/tmp/t102
bash $K/betik/kos.sh 295 "{\"kok\":\"$N\",\"dizin\":\"$D/devir-oneri2\",$L,\"devirli\":true,$OK,\"cikti\":\"$C/t102-devir-oneri2.json\"}"
cp -r $D/u0 $D/s-oneri2; bash $K/betik/kos.sh 295 "{\"kok\":\"$N\",\"dizin\":\"$D/s-oneri2\",$L,\"devirli\":true,\"bas\":\"2027-01-11\",\"durum\":\"$D/u0.json\",$OK,\"cikti\":\"$C/t102-s-oneri2.json\"}"
L='"tohum":1,"n":75'; D=$K/tmp/t1
bash $K/betik/kos.sh 295 "{\"kok\":\"$N\",\"dizin\":\"$D/devir-oneri2\",$L,\"devirli\":true,$OK,\"cikti\":\"$C/t1-devir-oneri2.json\"}"
cp -r $D/u0 $D/s-oneri2; bash $K/betik/kos.sh 295 "{\"kok\":\"$N\",\"dizin\":\"$D/s-oneri2\",$L,\"devirli\":true,\"bas\":\"2027-01-11\",\"durum\":\"$D/u0.json\",$OK,\"cikti\":\"$C/t1-s-oneri2.json\"}"
