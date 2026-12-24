#!/bin/bash
# Z2: eski kod kırmızısı (Z1 commit'i) + altı mutant. Kendi ağacı: kucuk-taban (4b03db6c2).
A=/root/destek-ortam/ana-yk/kucuk-taban; Z=/root/destek-ortam/ana-yk/zemin-255; T=/root/destek-ortam/ana-yk/ek-tmp
D="server/lib/devir/apply.mjs server/lib/devir/archive-open.mjs server/lib/devir/devir-worker.mjs server/lib/devir/iletiler.mjs server/routes/devir.mjs"
cd $A || exit 1
export ONCELIK=2 YER_BEKLE=7000 SURE=280
cp $Z/test/devir-yenile-surum-255.test.mjs test/
git checkout -q 4b03db6c2 -- $D || exit 1
bash $T/kos.sh $A z2-eskikod test/devir-yenile-surum-255.test.mjs 2>&1 | head -1
for m in m1 m2 m3 m5 m6; do
  for f in $D; do cp $Z/$f $f; done
  python3 -I $T/z2-mutant.py $m || { echo "$m uygulanamadı"; continue; }
  bash $T/kos.sh $A z2-$m test/devir-yenile-surum-255.test.mjs 2>&1 | head -1
done
for f in $D; do cp $Z/$f $f; done
python3 -I $T/z2-mutant.py m4 && SURE=560 bash $T/kos.sh $A z2-m4 test/d1-supheli-fatura-devir-254.test.mjs 2>&1 | head -4
git checkout -q 4b03db6c2 -- $D
