#!/bin/bash
# 2.5.3 P2b (5323a7d62) ana oturum yeniden koşusu: yeni testler iki TZ, kf (beklenen 1 kırmızı), eski kod kırmızısı iki TZ, mutant a / b / e, kâhin (defter + muhasebe sürücüsü).
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p2b-yk
Y=$D/p2b-yk; E=$D/p2b-eski; M=$D/p2b-mut; TD=$D/tmp-p2b-yk; mkdir -p $TD; export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
yaz(){ echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
for w in "$Y 5323a7d62" "$E t253-p2b-taban" "$M 5323a7d62"; do set -- $w; [ -d $1 ] || { git -C $AN worktree add -q --detach $1 $2 && ln -s $AN/node_modules $1/node_modules; } || exit 1; done
YT="test/devir-p2b-kdv-k2-253.test.mjs test/p2b-kalemsiz-iade-bolme-253.test.mjs test/devir-p2-kdv-yil-siniri-253.test.mjs"
if [ ! -f $E/test/devir-p2b-kdv-k2-253.test.mjs ]; then cp $Y/test/devir-p2b-kdv-k2-253.test.mjs $Y/test/p2b-kalemsiz-iade-bolme-253.test.mjs $E/test/ && cp -r $Y/test/fixtures/p2b-v252 $E/test/fixtures/ || exit 1; fi
kos(){ local k=$1 ad=$2 tz=$3; shift 3; ( cd $k && TZ=$tz KANIT_DIR=$O/kanit node tools/kanit.mjs kos $ad -- "$@" ) > $O/$ad.out 2>&1; yaz "$ad TZ=$tz çıkış $? · $(grep -m1 '\[kanit\]' $O/$ad.out | cut -c1-220)"; }
yaz "BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)"
for tz in UTC Europe/Istanbul; do s=${tz##*/}
  kos $Y p2b-yk-yeni-$s $tz node --test $YT
  kos $E p2b-yk-eski-$s $tz node --test test/devir-p2b-kdv-k2-253.test.mjs test/p2b-kalemsiz-iade-bolme-253.test.mjs
done
kos $Y p2b-yk-kf-UTC UTC node --test test/kf-guncel-kilit-253.p1b-bekliyor.mjs
cp $Y/docs/kanit/2026-12-13/p2b-mutantlar.py.txt $TD/mutantlar.py
for m in a b e; do
  git -C $M checkout -q -- server && python3 -I $TD/mutantlar.py $M $m > /dev/null || { yaz "mutant $m uygulanamadı"; continue; }
  ( cd $M && TZ=UTC node --test --test-reporter=tap test/devir-p2b-kdv-k2-253.test.mjs test/p2b-kalemsiz-iade-bolme-253.test.mjs ) > $O/mutant-$m.log 2>&1
  yaz "mutant $m çıkış $? · $(grep -E '^# (pass|fail)' $O/mutant-$m.log | tr '\n' ' ') · ilk: $(grep -m1 -A3 '^not ok' $O/mutant-$m.log | tr '\n' ' ' | cut -c1-200)"
done
git -C $M checkout -q -- server
( cd $Y && TZ=UTC KANIT_DIR=$O/kanit timeout 3000 node tools/kanit.mjs kos p2b-yk-kahin-defter -- npm run test:kahin-defter ) > $O/kahin-defter.out 2>&1; yaz "kahin-defter çıkış $? · $(grep -m1 '\[kanit\]' $O/kahin-defter.out | cut -c1-200)"
( cd $Y && TZ=UTC KANIT_DIR=$O/kanit timeout 3000 node tools/kanit.mjs kos p2b-yk-surucu -- npm run test:surucu-muhasebe ) > $O/surucu.out 2>&1; yaz "surucu çıkış $? · $(grep -m1 '\[kanit\]' $O/surucu.out | cut -c1-200)"
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)"
