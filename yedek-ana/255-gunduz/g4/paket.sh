#!/bin/bash
# gunluk paketi: ekran senaryosu + iki saat diliminde birim + eski kodlarda kırmızı
T=/root/destek-ortam/ana-yk/ek-tmp; A=/root/destek-ortam/ana-yk/gunluk-255; Y=/root/destek-ortam/ana-yk/ek-tmp/g4
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 YER_BEKLE=7000 ONCELIK=3
(cd $A && mkdir -p $Y/tmp-e2e && TMPDIR=$Y/tmp-e2e bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node test/e2e/senaryo-gunluk-255.mjs > $Y/e2e.txt 2>&1; echo "e2e çıkış $?"; grep "✗" $Y/e2e.txt | sort -u | cut -c1-260) &
(for z in UTC Europe/Istanbul; do e=gunluk-${z##*/}; TZ=$z ES=2 SURE=580 bash $T/kos.sh $A $e test/gunluk-255.test.mjs test/alis-fiyati-255.test.mjs; done) &
wait
