#!/bin/bash
# uc-ilk.sh — üç küçük düzeltme: iki yeni test dosyası iki saat diliminde (son kod) + eski kod kırmızısı (t254-rapor, yalnız yeni testler)
Y=/root/destek-ortam/ana-yk/d1t2-254; T="test/iki-kart-devir-254.test.mjs test/d2-yenile-iadeli-fatura-254.test.mjs"; export ONCELIK=3 YER_BEKLE=1800 SURE=900 ES=2
(TZ=Europe/Istanbul bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh $Y uc-ist $T 2>&1 | cut -c1-220) &
(TZ=UTC bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh $Y uc-utc $T 2>&1 | cut -c1-220) &
(TZ=Europe/Istanbul bash /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/mutant-uc.sh /root/destek-ortam/ana-yk/ik3-kirmizi uc-eski eski 2>&1 | cut -c1-220) &
wait; date -u +%H:%M:%S
