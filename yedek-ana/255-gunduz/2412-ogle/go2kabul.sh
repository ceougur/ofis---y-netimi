#!/bin/bash
# Gider Ödemesi turunun gizli kabulü (go2k2 = 2e24fc6b9) + yeniden ekran senaryosu (takvim kartı adımı)
export KOK=/root/destek-ortam/ana-yk/ek-tmp/go2k2 ONCELIK=2 YER_BEKLE=7000
( SURE=300 CIKTI=go2-kabul-ekran.txt bash /root/destek-ortam/255-dalga1/kos.sh go kabul-ekran.mjs | tail -2 | cut -c1-200 ) &
( SURE=300 CIKTI=go2-kabul-ekran2.txt bash /root/destek-ortam/255-dalga1/kos.sh go kabul-ekran2.mjs | tail -2 | cut -c1-200 ) &
( SURE=300 CIKTI=go2-kabul-para.txt bash /root/destek-ortam/255-dalga1/kos.sh go kabul-para.mjs | tail -2 | cut -c1-200 ) &
( SURE=300 CIKTI=go2-kabul-defter.txt bash /root/destek-ortam/255-dalga1/kos.sh go kabul-defter.mjs | tail -2 | cut -c1-200 ) &
( cd /root/destek-ortam/ana-yk/ek-tmp && DIL=C.UTF-8 SURE=400 bash e2e1.sh $KOK go2-e7 senaryo-gider-odemesi-255 ) &
wait; echo BİTTİ
