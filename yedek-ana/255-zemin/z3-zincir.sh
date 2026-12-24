#!/bin/bash
# Z3 (hesap adları): yeni kod testleri ve komşuları (zemin-255), sonra eski kod kırmızısı (kucuk-taban = Z1 + eski adlar) ve mutant 22 / 23.
Z=/root/destek-ortam/ana-yk/zemin-255; A=/root/destek-ortam/ana-yk/kucuk-taban; T=/root/destek-ortam/ana-yk/ek-tmp
export ONCELIK=2 YER_BEKLE=7000 SURE=560
bash $T/kos.sh $Z z3-yeni $(tr '\n' ' ' < $T/z3-komsu.txt) 2>&1 | head -6
# eski kod: yalnız test dosyaları yeni, program eski
cd $A || exit 1
Y="test/devir-d3-ileti-tum.test.mjs test/devir-d3-ileti.test.mjs test/hesap-plani-sinif-250.test.mjs test/kta2-g1-252.test.mjs"
for f in $Y; do cp $Z/$f $f; done
bash $T/kos.sh $A z3-eski $Y 2>&1 | head -12
git checkout -q 4b03db6c2 -- $Y
# mutant 22 ve 23 (kendi ayrı kopyasında: kucuk-taban'a yeni program + yeni test)
for f in $Y test/hesap-plani-sinif-250-mutasyon.mjs server/lib/general-ledger.mjs; do cp $Z/$f $f; done
HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 280 node test/hesap-plani-sinif-250-mutasyon.mjs --kopya $A --yalniz 1,22,23 > $T/z3-mutant.txt 2>&1; echo "z3-mutant çıkış $?"; tail -n 5 $T/z3-mutant.txt | cut -c1-240
git checkout -q 4b03db6c2 -- $Y test/hesap-plani-sinif-250-mutasyon.mjs server/lib/general-ledger.mjs
git status -s
