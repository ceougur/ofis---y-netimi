#!/bin/bash
# son-kosular.sh <ağaç> <etiket> — düzeltmelerin son hâlinde kısa koşular (her biri ortak sıraya kendisi girer): iki saat dilimi, rastgele iki kart dizileri, D1 / D2 / IK gizli kabulleri. Özet: gece/<etiket>.txt
A=$1; E=$2; D=/root/destek-ortam/254-hazirlik; S=$D/d1t2/gece/$E.txt; : > $S; yaz() { echo "$(date -u +%H:%M) $*" >> $S; }
export YER_BEKLE=7200
T="test/iki-kart-devir-254.test.mjs test/devir-net-kalan-rapor-254.test.mjs test/d1-ocak-tahsilati-devir-254.test.mjs test/d1-supheli-sinif-254.test.mjs test/d2-yenile-iadeli-fatura-254.test.mjs test/d1-supheli-fatura-devir-254.test.mjs"
(TZ=UTC SURE=1500 ES=2 ONCELIK=4 bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh $A utc-$E $T > /dev/null 2>&1; yaz "UTC $(grep -a '^# \(tests\|pass\|fail\|cancelled\|skipped\)\|^ℹ \(tests\|pass\|fail\|cancelled\|skipped\)' /root/destek-ortam/ana-yk/ek-tmp/utc-$E.txt | tr '\n' ' ')") &
(cd $D/dalga2/ikikart/dk && bash seri-yeni.sh $A $E :11:130:0 :12:130:1 temiz:31:110:1 degis:41:110:0 sup:21:110:0 > cikti/seri-$E.txt 2>&1; yaz "SERİ $(tail -3 cikti/seri-$E.txt | tr '\n' ' ' | cut -c1-300)"; python3 -I sinif.py $E :11 :12 temiz:31 degis:41 sup:21 > cikti/sinif-$E.txt 2>&1; python3 -I ger.py $E :11 :12 temiz:31 degis:41 sup:21 > cikti/ger-$E.txt 2>&1; yaz "SERİ okundu") &
(for b in kabul-d1:900 kabul-d1-yenile:900 kabul-d1b-yenile:900 kabul-p1:900 kabul-d4:900; do ONCELIK=5 ESKI=/root/destek-ortam/ana-yk/son3 KOK=$A CIKTI=${b%:*}-$E.out SURE=${b#*:} bash $D/dalga1/kos.sh para ${b%:*}.mjs > /dev/null 2>&1; yaz "D1 ${b%:*} $(tail -2 $D/dalga1/para/${b%:*}-$E.out | tr '\n' ' ' | cut -c1-200)"; done) &
(ONCELIK=6 bash $D/dalga2/yenile/kabul-kos.sh $A $E > /dev/null 2>&1; yaz "D2 $(tr '\n' ' ' < $D/dalga2/yenile/ozet-$E.txt | cut -c1-600)") &
(ONCELIK=6 bash $D/dalga2/ikikart/kabul-kos.sh $A $E > /dev/null 2>&1; yaz "IK $(tr '\n' ' ' < $D/dalga2/ikikart/ozet-$E.txt | cut -c1-600)") &
wait; yaz BİTTİ
