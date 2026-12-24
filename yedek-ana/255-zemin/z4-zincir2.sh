#!/bin/bash
# Z4 (Ç6-ÖN taşıma), düzeltilmiş testler: yeni kod UTC + İstanbul; eski program (kucuk-taban = 11da0f053, yalnız yeni test dosyaları) KIRMIZI olmalı; komşular; mutant yok (tek dal, eski kod kırmızısı dişi gösterir).
Z=/root/destek-ortam/ana-yk/zemin-z4; E=/root/destek-ortam/ana-yk/kucuk-taban; T=/root/destek-ortam/ana-yk/ek-tmp
export ONCELIK=3 YER_BEKLE=7000 SURE=900
cd $Z || exit 1
TZ=UTC bash $T/kos.sh $Z z4-utc test/c6on-bulgu1.test.mjs test/c6on-surum-sinif.test.mjs test/c6h-tek-okuma.test.mjs 2>&1 | head -8
bash $T/kos.sh $E z4-eski test/c6on-bulgu1.test.mjs test/c6on-surum-sinif.test.mjs test/c6h-tek-okuma.test.mjs 2>&1 | head -12
bash $T/kos.sh $Z z4-ist test/c6on-bulgu1.test.mjs test/c6on-surum-sinif.test.mjs test/c6h-tek-okuma.test.mjs 2>&1 | head -8
bash $T/kos.sh $Z z4-komsu $(ls test/c6h-*.test.mjs | grep -v tek-okuma) test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs 2>&1 | head -8
