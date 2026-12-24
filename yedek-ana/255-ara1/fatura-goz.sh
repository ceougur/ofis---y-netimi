#!/bin/bash
# B2, B3: yeni kod + düzeltmesiz kod (tablo-255 = 22b75f375) aynı testlerle; sonra ekran senaryosu iki kodda
T=/root/destek-ortam/ana-yk/ek-tmp; Y=/root/destek-ortam/ana-yk/zemin-255; E=/root/destek-ortam/ana-yk/tablo-255; cd $T
ES=2 SURE=400 ONCELIK=4 bash kos.sh $Y b3-yeni test/kdv-donem-etiketi-255.test.mjs test/yevmiye-hesap-suzgeci-255.test.mjs test/raporlar-224.test.mjs
cp $Y/test/kdv-donem-etiketi-255.test.mjs $E/test/gecici-b3.test.mjs; ES=1 SURE=200 ONCELIK=4 bash kos.sh $E b3-eski test/gecici-b3.test.mjs; grep -E "actual|AssertionError" b3-eski.txt | cut -c1-260 | head -4; rm $E/test/gecici-b3.test.mjs
DIL=C.UTF-8 SURE=600 ONCELIK=4 bash e2e1.sh $Y b2-yeni senaryo-fatura-iptal-255
grep -E "gece|dün açılmış|yazılan gün" b2-yeni.txt | cut -c1-200
cp $Y/test/e2e/senaryo-fatura-iptal-255.mjs $E/test/e2e/gecici-b2.mjs; DIL=C.UTF-8 SURE=600 ONCELIK=4 bash e2e1.sh $E b2-eski gecici-b2; grep -E "gece|dün açılmış|yazılan gün" b2-eski.txt | cut -c1-200; rm $E/test/e2e/gecici-b2.mjs; git -C $E status -s
