#!/bin/bash
# Z2 mutant m5'in doğru hâli (önceki yazım işleç önceliği yüzünden mutant değildi).
A=/root/destek-ortam/ana-yk/kucuk-taban; Z=/root/destek-ortam/ana-yk/zemin-255; T=/root/destek-ortam/ana-yk/ek-tmp
D="server/lib/devir/apply.mjs server/lib/devir/archive-open.mjs server/lib/devir/devir-worker.mjs server/lib/devir/iletiler.mjs server/routes/devir.mjs"
cd $A || exit 1
export ONCELIK=2 YER_BEKLE=7000 SURE=280
for f in $D; do cp $Z/$f $f; done
python3 -I $T/z2-mutant.py m5 || exit 1
bash $T/kos.sh $A z2-m5b test/devir-yenile-surum-255.test.mjs 2>&1 | head -1
git checkout -q 4b03db6c2 -- $D
