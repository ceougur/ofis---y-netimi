#!/bin/bash
# Z2: yeni test, Z2'siz kodda (Z1 commit'i 4b03db6c2) kırmızı mı, neden?
A=/root/destek-ortam/ana-yk/kucuk-taban
cd $A || exit 1
git status --short | head -3
cp /root/destek-ortam/ana-yk/zemin-255/test/devir-yenile-surum-255.test.mjs test/
ONCELIK=2 YER_BEKLE=7000 SURE=280 bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh $A z2-eskikod test/devir-yenile-surum-255.test.mjs
