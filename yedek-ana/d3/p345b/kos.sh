#!/bin/bash
# P345b ana oturum yeniden koşusu (t253-p345b; eski kod t253-p345 + yeni testler)
Y=/root/destek-ortam/ana-yk/p345b; E=/root/destek-ortam/ana-yk/p345b-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p345b; S=$O/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
DEG="test/devir-p4a-yaslandirma-253.test.mjs test/kilit-iletileri-p3b-253.test.mjs test/devir-d4a9-ileti.test.mjs test/fatura-244-numara-tarih-onay.test.mjs test/silinenler-donem-kilidi-244.test.mjs test/devir-d4a1-taban.test.mjs"
for f in $DEG test/e2e/gg244-numara-tarih-onay.mjs; do cp $Y/$f $E/$f || exit 1; done
oz(){ echo "$(date -u +%H:%M:%S) $1 çıkış $2 · $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $3 | tr '\n' ' ')" >> $S; }
tst(){ # ad dizin TZ dosyalar...
  local ad=$1 d=$2 tz=$3; shift 3; local out=$O/$ad-$(echo $tz|tr / -).out
  (cd $d && TZ=$tz node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "$@" > $out 2>&1); oz "$ad $tz" $? $out; }
e2e(){ local ad=$1 d=$2 tz=$3 sc=$4; local out=$O/$ad-$(echo $tz|tr / -).out
  (cd $d && TZ=$tz npm run -s $sc > $out 2>&1); echo "$(date -u +%H:%M:%S) $ad $tz çıkış $? · $(tail -3 $out | tr '\n' ' ' | cut -c1-200)" >> $S; }
for tz in UTC Europe/Istanbul; do
  tst yeni $Y $tz $DEG
  tst eski $E $tz $DEG
  e2e gg244-yeni $Y $tz test:gg244-numara-tarih-onay
  e2e gg244-eski $E $tz test:gg244-numara-tarih-onay
done
cd $Y
KOMSU=$(ls test/*.test.mjs | grep -E "^test/(devir|.*kilit|.*yaslandirma|birlesik-d-ktb-supheli-252|mutabakat|guvenilirlik|banka-210-mutabakat)" | tr '\n' ' ')
echo "komşu dosya sayısı: $(echo $KOMSU | wc -w)" >> $S
for tz in UTC Europe/Istanbul; do tst komsu $Y $tz $KOMSU; done
for sc in test:senaryo-supheli-230 test:senaryo-d5t3-b5-252 test:senaryo-kilit-iletileri-253; do e2e ${sc#test:} $Y Europe/Istanbul $sc; done
(cd $Y && TZ=Europe/Istanbul node --disable-warning=ExperimentalWarning test/e2e/senaryo-d5-devir-252.mjs > $O/d5-devir-252.out 2>&1); echo "$(date -u +%H:%M:%S) d5-devir-252 IST çıkış $? · $(tail -3 $O/d5-devir-252.out | tr '\n' ' ' | cut -c1-200)" >> $S
for tz in UTC Europe/Istanbul; do
  (cd $Y && TZ=$tz npm run -s test:kahin-cari > $O/kahin-cari-$(echo $tz|tr / -).out 2>&1); echo "$(date -u +%H:%M:%S) kâhin cari $tz çıkış $? · $(grep -m1 'ÖZET' $O/kahin-cari-$(echo $tz|tr / -).out | cut -c1-200)" >> $S
  (cd $Y && TZ=$tz npm run -s test:kahin-defter > $O/kahin-defter-$(echo $tz|tr / -).out 2>&1); echo "$(date -u +%H:%M:%S) kâhin defter $tz çıkış $? · $(grep -m1 'ÖZET' $O/kahin-defter-$(echo $tz|tr / -).out | cut -c1-200)" >> $S
done
echo "$(date -u +%H:%M:%S) BİTTİ" >> $S
