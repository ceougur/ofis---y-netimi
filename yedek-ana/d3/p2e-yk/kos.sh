#!/bin/bash
# 2.5.3 P2d + P2e (bb49c6207 = t253-p2e) ana oturum yeniden koşusu:
#  alan testleri iki TZ (yeni); eski kod 1 = t253-p2c (+ yeni p2d testi + fikstürler) iki TZ; eski kod 2 = t253-p2d (+ P2e'nin iki beklentisi) — yalnız P2e'nin farkı kırmızı mı;
#  ana oturum mutantları iii (yalnız devredilen yıl) ve v (ilk eksiyle eşle); 2.5.3'ün kendi devri: ana oturumun uret-c (C0 / C1 / C2) iki TZ + ajanın rastgele betiği C4 + 30 tohum (UTC);
#  ana oturumun Y-1 betiği (v2.5.2 verisi V0 / V1 / V2) iki TZ; kâhin defter + muhasebe sürücüsü (ders 60 — komşu taraması birleşim adayında bir kez).
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p2e-yk
Y=$D/p2d-yk; E1=$D/p2e-eski-p2c; E2=$D/p2e-eski-p2d; M=$D/p2e-mut; TD=$D/tmp-p2e-yk; mkdir -p $TD $O; export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
yaz(){ echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
[ "$(git -C $Y rev-parse --short=9 HEAD)" = bb49c6207 ] || { yaz "Y HEAD beklenmiyor"; exit 1; }
for w in "$E1 t253-p2c" "$E2 t253-p2d" "$M t253-p2e"; do set -- $w; [ -d $1 ] || { git -C $AN worktree add -q --detach $1 $2 && ln -s $AN/node_modules $1/node_modules; } || exit 1; done
P2D=test/devir-p2d-kdv-acilis-253.test.mjs; P2C=test/devir-p2c-kdv-acilis-253.test.mjs
ALAN="$P2D $P2C test/devir-p2b-kdv-k2-253.test.mjs test/devir-p2-kdv-yil-siniri-253.test.mjs test/devir-son-o1-kdv-azalis-252.test.mjs"
if [ ! -f $E1/$P2D ]; then cp $Y/$P2D $E1/$P2D && rm -rf $E1/test/fixtures/p2c-v252 && cp -r $Y/test/fixtures/p2c-v252 $E1/test/fixtures/ || exit 1; fi
cp $Y/$P2D $E2/$P2D && cp $Y/$P2C $E2/$P2C || exit 1
kos(){ local k=$1 ad=$2 tz=$3; shift 3; ( cd $k && TZ=$tz KANIT_DIR=$O/kanit node tools/kanit.mjs kos $ad -- "$@" ) > $O/$ad.out 2>&1; yaz "$ad TZ=$tz çıkış $? · $(grep -m1 '\[kanit\]' $O/$ad.out | cut -c1-220)"; }
yaz "BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)"
for tz in UTC Europe/Istanbul; do s=${tz##*/}
  kos $Y p2e-yk-yeni-$s $tz node --test $ALAN
  kos $E1 p2e-yk-eski-p2c-$s $tz node --test --test-reporter=tap $P2D
  kos $E2 p2e-yk-eski-p2d-$s $tz node --test --test-reporter=tap $P2D $P2C
done
cat > $TD/mut.py <<'PY'
import sys
p=sys.argv[2]+"/server/lib/vat-carry.mjs"; s=open(p,encoding="utf-8").read()
if sys.argv[1]=="iii":
    a="""    if (minor < 0) {
      open.push({ period, minor });
      continue;
    }
    if (yearOf(period) < closing) continue;"""
    b="""    if (yearOf(period) < closing) continue;
    if (minor < 0) {
      open.push({ period, minor });
      continue;
    }"""
elif sys.argv[1]=="v":
    a="const near = open[open.length - 1];"; b="const near = open[0];"
assert s.count(a)==1, sys.argv[1]; open(p,"w",encoding="utf-8").write(s.replace(a,b))
PY
for m in iii v; do
  git -C $M checkout -q -- server && python3 -I $TD/mut.py $m $M || { yaz "mutant $m uygulanamadı"; continue; }
  ( cd $M && TZ=UTC node --test --test-reporter=tap $P2D $P2C ) > $O/mutant-$m.log 2>&1
  yaz "mutant $m çıkış $? · $(grep -E '^# (pass|fail)' $O/mutant-$m.log | tr '\n' ' ') · ilk: $(grep -m1 '^ *not ok' $O/mutant-$m.log | cut -c1-200)"
done
git -C $M checkout -q -- server
for tz in UTC Europe/Istanbul; do for k in C0 C1 C2; do
  ( cd $D/dkp2c-yu && TZ=$tz KIP=$k KOK=$Y timeout 600 node uret-c.mjs ) > $O/c-$k-${tz##*/}.txt 2>&1; yaz "uret-c $k $tz çıkış $? · $(grep -E 'Ocak 2027 mahsubu|DURDU' $O/c-$k-${tz##*/}.txt | tr '\n' ' ' | cut -c1-260)"
done; done
for k in V0 V1 V2; do for tz in UTC Europe/Istanbul; do
  ( cd $Y && TZ=$tz KOK=$Y SRC=$D/dkp2-yu/out/$k timeout 600 node --disable-warning=ExperimentalWarning $D/dkp2-yu/docs/kanit/2026-12-13/dk-p2/s2-ac.mjs ) > $O/y1-$k-${tz##*/}.txt 2>&1; yaz "y1 $k $tz çıkış $? · $(grep -E '^liste \[|^Ocak yeniden|^liste sonra' $O/y1-$k-${tz##*/}.txt | tr '\n' ' ' | cut -c1-300)"
done; done
( cd $Y && TZ=UTC KIP=C4 KOK=$Y timeout 600 node docs/kanit/2026-12-13/p2d/rastgele.mjs ) > $O/c4.txt 2>&1; yaz "C4 çıkış $? · $(tail -2 $O/c4.txt | tr '\n' ' ' | cut -c1-300)"
( cd $Y && TZ=UTC TOHUMLAR=1-30 KOK=$Y timeout 3600 node docs/kanit/2026-12-13/p2d/rastgele.mjs ) > $O/rastgele-UTC.txt 2>&1; yaz "rastgele 1-30 UTC çıkış $? · $(tail -1 $O/rastgele-UTC.txt | cut -c1-300)"
( cd $Y && TZ=UTC KANIT_DIR=$O/kanit timeout 3000 node tools/kanit.mjs kos p2e-yk-kahin-defter -- npm run test:kahin-defter ) > $O/kahin-defter.out 2>&1; yaz "kahin-defter çıkış $? · $(grep -m1 '\[kanit\]' $O/kahin-defter.out | cut -c1-200)"
( cd $Y && TZ=UTC KANIT_DIR=$O/kanit timeout 3000 node tools/kanit.mjs kos p2e-yk-surucu -- npm run test:surucu-muhasebe ) > $O/surucu.out 2>&1; yaz "surucu çıkış $? · $(grep -m1 '\[kanit\]' $O/surucu.out | cut -c1-200)"
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)"
