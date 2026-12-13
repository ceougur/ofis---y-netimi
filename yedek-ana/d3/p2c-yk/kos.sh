#!/bin/bash
# 2.5.3 P2c (81a708429) ana oturum yeniden koşusu: alan testleri iki TZ, eski kod (t253-p2b + yeni / değişen testler + fikstür) iki TZ, mutant a / c / d2,
# ana oturumun BAĞIMSIZ Y-1 betiği (dkp2-yu, ajanın testi değil) V0/V1/V2 yeni kodla, kâhin defter + muhasebe sürücüsü.
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p2c-yk
Y=$D/p2c-yk; E=$D/p2c-eski; M=$D/p2c-mut; TD=$D/tmp-p2c-yk; mkdir -p $TD; export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
yaz(){ echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
for w in "$Y 81a708429" "$E t253-p2b" "$M 81a708429"; do set -- $w; [ -d $1 ] || { git -C $AN worktree add -q --detach $1 $2 && ln -s $AN/node_modules $1/node_modules; } || exit 1; done
YENI="test/devir-p2c-kdv-acilis-253.test.mjs test/devir-son-o1-kdv-azalis-252.test.mjs test/devir-p2-kdv-yil-siniri-253.test.mjs"
ALAN="$YENI test/devir-p2b-kdv-k2-253.test.mjs"
if [ ! -d $E/test/fixtures/p2c-v252 ]; then for f in $YENI; do cp $Y/$f $E/$f || exit 1; done; cp -r $Y/test/fixtures/p2c-v252 $E/test/fixtures/ || exit 1; fi
kos(){ local k=$1 ad=$2 tz=$3; shift 3; ( cd $k && TZ=$tz KANIT_DIR=$O/kanit node tools/kanit.mjs kos $ad -- "$@" ) > $O/$ad.out 2>&1; yaz "$ad TZ=$tz çıkış $? · $(grep -m1 '\[kanit\]' $O/$ad.out | cut -c1-220)"; }
yaz "BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)"
for tz in UTC Europe/Istanbul; do s=${tz##*/}
  kos $Y p2c-yk-yeni-$s $tz node --test $ALAN
  kos $E p2c-yk-eski-$s $tz node --test $YENI
done
# Ana oturumun kendi Y-1 betiği, yeni kodla (veri dkp2-yu/out'ta v2.5.2 ile üretilmiş)
for k in V0 V1 V2; do for tz in UTC Europe/Istanbul; do
  ( cd $Y && TZ=$tz KOK=$Y SRC=$D/dkp2-yu/out/$k timeout 600 node --disable-warning=ExperimentalWarning $D/dkp2-yu/docs/kanit/2026-12-13/dk-p2/s2-ac.mjs ) > $O/y1-$k-${tz##*/}.txt 2>&1; yaz "y1 $k $tz çıkış $? · $(grep -E '^liste \[|^Ocak yeniden|^liste sonra' $O/y1-$k-${tz##*/}.txt | tr '\n' ' ' | cut -c1-300)"
done; done
sed "s#/root/destek-ortam/p2c/mut#$M#" $Y/docs/kanit/2026-12-13/p2c/p2c-mutant.py.txt > $TD/mutant.py || exit 1
for m in a c d2; do
  git -C $M checkout -q -- server && python3 -I $TD/mutant.py $m > /dev/null || { yaz "mutant $m uygulanamadı"; continue; }
  ( cd $M && TZ=UTC node --test --test-reporter=tap test/devir-p2c-kdv-acilis-253.test.mjs ) > $O/mutant-$m.log 2>&1
  yaz "mutant $m çıkış $? · $(grep -E '^# (pass|fail)' $O/mutant-$m.log | tr '\n' ' ') · ilk: $(grep -m1 -A3 '^not ok' $O/mutant-$m.log | tr '\n' ' ' | cut -c1-200)"
done
git -C $M checkout -q -- server
( cd $Y && TZ=UTC KANIT_DIR=$O/kanit timeout 3000 node tools/kanit.mjs kos p2c-yk-kahin-defter -- npm run test:kahin-defter ) > $O/kahin-defter.out 2>&1; yaz "kahin-defter çıkış $? · $(grep -m1 '\[kanit\]' $O/kahin-defter.out | cut -c1-200)"
( cd $Y && TZ=UTC KANIT_DIR=$O/kanit timeout 3000 node tools/kanit.mjs kos p2c-yk-surucu -- npm run test:surucu-muhasebe ) > $O/surucu.out 2>&1; yaz "surucu çıkış $? · $(grep -m1 '\[kanit\]' $O/surucu.out | cut -c1-200)"
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)"
