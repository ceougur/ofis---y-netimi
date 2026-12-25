#!/bin/bash
cd /root/destek-ortam/yer-ekran-diger-curut; B=$PWD; export TMPDIR=$B/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
case $1 in
 bozuk) for a in . denek; do for h in ayni tekkayit ikicari; do (cd $a; echo "== $a $h"; timeout 100 node test/yer-iki-bozuk.mjs $h 2>&1 | grep -v Warning); done; done > cikti/bozuk.txt;;
 ekran) for a in $B $B/denek; do echo "== $a"; AGAC=$a node veri/ekran.mjs 2>&1; done > cikti/ekran.txt;;
 g37) for a in . denek; do (cd $a; echo "== $a"; node --test --test-reporter=tap test/yer-g37.test.mjs 2>&1; echo cikis $?); done > cikti/g37.txt;;
 a20) for j in a20 a20b a20c; do AGAC=$B/denek SON=1 node veri/adim2.mjs guncel veri/$j.json; echo "cikis $?"; done > cikti/denek-a20.txt 2>&1;;
esac
[ $1 = eski ] && { AGAC=$B SON=1 node veri/adim2.mjs v2.5.4 veri/a20.json > cikti/v254-a20.txt 2>&1; echo cikis $? >> cikti/v254-a20.txt; }
exit 0
