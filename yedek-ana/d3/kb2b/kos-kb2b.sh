#!/bin/bash
# 2.5.3 KB-2b (muhasebe kâhini bakım 21) ana oturum yeniden koşusu (ders 16): kopya /root/destek-ortam/ana-yk/kb2b = 094811db1 (claude/ajan-253-kb2b ucu);
# eski kâhin = bakım 20 (git archive 974436858 test/bagimsiz/muhasebe → ana-yk/kb2b-eski; içine YENİ test_model.py + senaryolar — ajanın kb2b-eski-kirmizi-kos.py yöntemi).
# Komutlar KB-2b raporunun §16'sından. Kullanım: bash /root/destek-ortam/yuk-kilit.sh bash kos-kb2b.sh <ana|tam-ist>
D=/root/destek-ortam/ana-yk; K=$D/kb2b; EK=$D/kb2b-eski; E=$EK/test/bagimsiz/muhasebe; AN=/home/user/ofis---y-netimi
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb2b; M=test/bagimsiz/muhasebe
TD=$D/tmp-kb2b; mkdir -p "$TD" "$O"
export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9
[ -d $K ] || { git -C $AN worktree add -q --detach $K 094811db1 && ln -s $AN/node_modules $K/node_modules; } || exit 1
if [ ! -f $E/model.py ]; then
  mkdir -p $EK && git -C $AN archive 974436858 $M | tar -x -C $EK || exit 1
  cp $K/$M/test_model.py $E/test_model.py && cp -r $K/$M/senaryolar/. $E/senaryolar/ || exit 1
fi
# (20:40 UTC düzeltme) ajanın yöntemi yeni senaryolar_elle.py'yi de taşır (_S206, _S210, ElleSenaryolar test_s2…_b21_); ilk koşuda eksikti → 7 test (15 değil).
cmp -s $K/$M/senaryolar_elle.py $E/senaryolar_elle.py || cp $K/$M/senaryolar_elle.py $E/senaryolar_elle.py || exit 1
kos() { local ad=$1 tz=$2; shift 2
  ( cd "$K" && TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c · $(grep -m1 '\[kanit\]' "$O/$ad.out" | cut -c1-200)" >> "$O/ozet.txt"; return 0; }
[ "$(git -C $K rev-parse HEAD)" = "094811db106cbba795966dfe324b5f51c9ba0c88" ] || { echo "kb2b HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLA $* yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
case "$1" in
eski)
  for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
    ( cd $E && TZ=$tz python3 -I -B $K/docs/kanit/2026-12-12/kb2b-eski-kirmizi-kos.py $E ) > $O/kb2b-yk-eski2-$s.txt 2>&1
    echo "$(date -u +%H:%M:%S) kb2b-yk-eski2-$s çıkış $? · $(grep -E '^# (tests|pass|fail)' $O/kb2b-yk-eski2-$s.txt | tr '\n' ' ')" >> $O/ozet.txt
  done;;
ana)
  kos kb2b-yk-oz-utc UTC python3 -I -B $M/test_model.py
  kos kb2b-yk-oz-ist Europe/Istanbul python3 -I -B $M/test_model.py
  for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
    ( cd $K && MUTASYON_ARALIK=467:483 MUTASYON_HIZLI=1 TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos kb2b-yk-mut-$s -- python3 -I -B $M/mutasyon.py ) > $O/kb2b-yk-mut-$s.out 2>&1
    echo "$(date -u +%H:%M:%S) kb2b-yk-mut-$s çıkış $? · $(grep -m1 '\[kanit\]' $O/kb2b-yk-mut-$s.out | cut -c1-200)" >> $O/ozet.txt
    ( cd $E && TZ=$tz python3 -I -B $K/docs/kanit/2026-12-12/kb2b-eski-kirmizi-kos.py $E ) > $O/kb2b-yk-eski-$s.txt 2>&1
    echo "$(date -u +%H:%M:%S) kb2b-yk-eski-$s çıkış $? · $(grep -E '^# (tests|pass|fail)' $O/kb2b-yk-eski-$s.txt | tr '\n' ' ')" >> $O/ozet.txt
  done
  for r in 348:349 372:374 431:432; do
    ( cd $K && MUTASYON_ARALIK=$r MUTASYON_HIZLI=1 TZ=UTC KANIT_DIR="$O/kanit" node tools/kanit.mjs kos kb2b-yk-hedef-${r/:/-} -- python3 -I -B $M/mutasyon.py ) > $O/kb2b-yk-hedef-${r/:/-}.out 2>&1
    echo "$(date -u +%H:%M:%S) kb2b-yk-hedef-$r çıkış $? · $(grep -m1 '\[kanit\]' $O/kb2b-yk-hedef-${r/:/-}.out | cut -c1-200)" >> $O/ozet.txt
  done
  ( cd $K && python3 -I -B $M/uret_beklenen.py --denetle > $O/kb2b-yk-denetle.txt 2>&1; echo "$(date -u +%H:%M:%S) kb2b-yk-denetle çıkış $?" >> $O/ozet.txt ) ;;
tam-ist)
  for r in 0:100 100:200 200:300 300:400 400:483; do
    ( cd $K && MUTASYON_ARALIK=$r MUTASYON_HIZLI=1 TZ=Europe/Istanbul KANIT_DIR="$O/kanit" timeout -k 5 1800 node tools/kanit.mjs kos kb2b-yk-tam-ist-${r/:/-} -- python3 -I -B $M/mutasyon.py ) > $O/kb2b-yk-tam-ist-${r/:/-}.out 2>&1
    echo "$(date -u +%H:%M:%S) kb2b-yk-tam-ist-$r çıkış $? · $(grep -m1 '\[kanit\]' $O/kb2b-yk-tam-ist-${r/:/-}.out | cut -c1-200)" >> $O/ozet.txt
  done ;;
*) echo "kip: ana | tam-ist" >> $O/ozet.txt; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $* yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
