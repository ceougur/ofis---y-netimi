#!/bin/bash
# P345c ana oturum yeniden koşusu (t253-p345c; eski kod t253-p345b + yeni test dosyası — düzeltme programda)
Y=/root/destek-ortam/ana-yk/p345c; E=/root/destek-ortam/ana-yk/p345c-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p345c; S=$O/ozet.txt; DK=/root/destek-ortam/ana-yedek/yedek-ana/d3/dkp345b-yu
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
DEG="test/devir-p4a-yaslandirma-253.test.mjs"
oz(){ echo "$(date -u +%H:%M:%S) $1 çıkış $2 · $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $3 | tr '\n' ' ')" >> $S; }
tst(){ local ad=$1 d=$2 tz=$3; shift 3; local out=$O/$ad-$(echo $tz|tr / -).out
  (cd $d && TZ=$tz node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "$@" > $out 2>&1); oz "$ad $tz" $? $out; }
e2e(){ local ad=$1 d=$2 tz=$3 sc=$4; local out=$O/$ad-$(echo $tz|tr / -).out
  (cd $d && TZ=$tz npm run -s $sc > $out 2>&1); echo "$(date -u +%H:%M:%S) $ad $tz çıkış $? · $(tail -3 $out | tr '\n' ' ' | cut -c1-200)" >> $S; }
for tz in UTC Europe/Istanbul; do
  tst yeni $Y $tz $DEG
  tst eski $E $tz $DEG
  for k in yeni:$Y eski:$E; do (cd $DK && ROOT=${k#*:} TZ=$tz node $DK/p1-taksit-kenar.mjs > $O/dk-${k%%:*}-$(echo $tz|tr / -).txt 2>&1); echo "$(date -u +%H:%M:%S) dk-betik ${k%%:*} $tz çıkış $?" >> $S; done
done
cd $Y
A=$(ls test/*.test.mjs | grep -E "^test/(devir|.*kilit|.*yaslandirma|birlesik-d-ktb-supheli-252|mutabakat|guvenilirlik|banka-210-mutabakat)")
B=$(grep -rlE "obligation-queue|receivable-aging|doubtful|plan-reader|obligation-input|cash-?flow|nakit|calendar|takvim|installment|taksit|aging|yaslandirma" test --include=*.test.mjs | grep -E "^test/[^/]+\.test\.mjs$")
KOMSU=$(printf '%s\n%s\n' "$A" "$B" | sort -u)
N=$(echo "$KOMSU" | wc -l); echo "komşu dosya sayısı: $N (ders 60 kümesi $(echo "$A"|wc -l) + içe aktaran / ekran taraması)" >> $S
P1=$(echo "$KOMSU" | awk 'NR%3==1'); P2=$(echo "$KOMSU" | awk 'NR%3==2'); P3=$(echo "$KOMSU" | awk 'NR%3==0')
tst komsu1 $Y Europe/Istanbul $P1; tst komsu2 $Y Europe/Istanbul $P2; tst komsu3 $Y Europe/Istanbul $P3
tst komsuA $Y UTC $A
for sc in test:senaryo-supheli-230 test:senaryo-d5t3-b5-252; do e2e ${sc#test:} $Y Europe/Istanbul $sc; done
(cd $Y && TZ=Europe/Istanbul node --disable-warning=ExperimentalWarning test/e2e/senaryo-d5-devir-252.mjs > $O/d5-devir-252.out 2>&1); echo "$(date -u +%H:%M:%S) d5-devir-252 IST çıkış $? · $(tail -3 $O/d5-devir-252.out | tr '\n' ' ' | cut -c1-200)" >> $S
for tz in UTC Europe/Istanbul; do
  (cd $Y && TZ=$tz npm run -s test:kahin-cari > $O/kahin-cari-$(echo $tz|tr / -).out 2>&1); echo "$(date -u +%H:%M:%S) kâhin cari $tz çıkış $? · $(grep -m1 'ÖZET' $O/kahin-cari-$(echo $tz|tr / -).out | cut -c1-200)" >> $S
  (cd $Y && TZ=$tz npm run -s test:kahin-defter > $O/kahin-defter-$(echo $tz|tr / -).out 2>&1); echo "$(date -u +%H:%M:%S) kâhin defter $tz çıkış $? · $(grep -m1 'ÖZET' $O/kahin-defter-$(echo $tz|tr / -).out | cut -c1-200)" >> $S
done
echo "$(date -u +%H:%M:%S) BİTTİ" >> $S
