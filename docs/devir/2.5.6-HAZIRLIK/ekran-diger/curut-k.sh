#!/bin/bash
# $1 etiket $2 sürüm
cd /root/destek-ortam/yer-ekran-diger-curut
for j in a20 a20b a20c; do AGAC=$PWD SON=1 node veri/adim2.mjs $2 veri/$j.json > cikti/$1-$j.txt 2>&1; echo "$j çıkış $?"; done
