#!/bin/bash
# 2.5.3 KB-1d (cari kâhini bakımı 44, 8d7e09aef) + KB-2c (muhasebe kâhini bakımı 22, 7487e0a26) ana oturum yeniden koşusu (ders 16, 38).
# Komutlar raporların 'yeniden koşulacak komutlar' bölümünden. Kullanım: bash kos.sh <ana|tam>  (her adım yuk-kilit.sh altında çağrılır)
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1d-kb2c
C1=$D/kb1d; E1=$D/kb1d-eski; C2=$D/kb2c; E2=$D/kb2c-eski; MC=test/bagimsiz/cari; MM=test/bagimsiz/muhasebe; KN=docs/kanit/2026-12-12
TD=$D/tmp-kb1d-kb2c; mkdir -p "$TD" "$O"; export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9
[ -d $C1 ] || { git -C $AN worktree add -q --detach $C1 8d7e09aef && ln -s $AN/node_modules $C1/node_modules; } || exit 1
[ -d $C2 ] || { git -C $AN worktree add -q --detach $C2 7487e0a26 && ln -s $AN/node_modules $C2/node_modules; } || exit 1
[ -f $E1/$MC/model.py ] || { mkdir -p $E1 && git -C $AN archive 22cd50715 $MC | tar -x -C $E1; } || exit 1
if [ ! -f $E2/$MM/model.py ]; then
  mkdir -p $E2 && git -C $AN archive 094811db1 $MM | tar -x -C $E2 || exit 1
  cp $C2/$MM/test_model.py $C2/$MM/senaryolar_elle.py $E2/$MM/ && cp -r $C2/$MM/senaryolar/. $E2/$MM/senaryolar/ || exit 1
fi
[ "$(git -C $C1 rev-parse --short=9 HEAD)" = 8d7e09aef ] && [ "$(git -C $C2 rev-parse --short=9 HEAD)" = 7487e0a26 ] || { echo "HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
kos() { local k=$1 ad=$2 tz=$3; shift 3
  ( cd "$k" && TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  yaz "$ad TZ=$tz çıkış $? · $(grep -m1 '\[kanit\]' "$O/$ad.out" | cut -c1-200)"; }
duz() { local k=$1 ad=$2 tz=$3; shift 3; ( cd "$k" && TZ=$tz "$@" ) > "$O/$ad.txt" 2>&1; yaz "$ad TZ=$tz çıkış $? · $(tail -3 "$O/$ad.txt" | tr '\n' ' ' | cut -c1-200)"; }
yaz "BAŞLA $1 yük $(cut -d' ' -f1-3 /proc/loadavg)"
case "$1" in
ana)
  for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
    kos $C1 kb1d-yk-oz-$s $tz python3 -I -B $MC/oz-test.py
    duz $C1 kb1d-yk-mut-$s $tz python3 -I -B $KN/kb1d-yeni-mutant.py $MC/model.py $MC/senaryolar 494 495
    duz $C1 kb1d-yk-eski-$s $tz python3 -I -B $KN/kb1d-eski-kirmizi.py $E1/$MC/model.py $MC/senaryolar/k42-03-c5c-ks42-sus-siniflari.json $MC/senaryolar/k43-02-c5c-ks42-2-fazla-gorunen-kalandan-avans.json $MC/senaryolar/k43-04-c5c-ks43-2-avansli-tahsilattan-sonra-kilit-kalkar.json $MC/senaryolar/k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc.json
    kos $C2 kb2c-yk-oz-$s $tz python3 -I -B $MM/test_model.py
    ( cd $C2 && MUTASYON_ARALIK=478:485 TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos kb2c-yk-mut-$s -- python3 -I -B $MM/mutasyon.py ) > $O/kb2c-yk-mut-$s.out 2>&1
    yaz "kb2c-yk-mut-$s çıkış $? · $(grep -m1 '\[kanit\]' $O/kb2c-yk-mut-$s.out | cut -c1-200)"
    duz $E2/$MM kb2c-yk-eski-$s $tz python3 -I -B test_model.py -v -k s212 -k s213 -k s214 -k KD3_AF -k B16_rastgele -k B22
  done
  duz $C1 kb1d-yk-g3 UTC python3 -I -B $KN/kb1d-g3.py $E1/$MC/model.py $MC/model.py $MC/senaryolar $MC/uretici.py;;
tam)
  for p in 1 2 3 4; do duz $C1 kb1d-yk-tam-utc-p$p UTC python3 -I -B $KN/kb1d-tam-mutasyon.py $MC/model.py $MC/senaryolar $MC/uretici.py $p 4; done
  for r in 0:100 100:200 200:300 300:400 400:485; do
    ( cd $C2 && MUTASYON_ARALIK=$r TZ=Europe/Istanbul KANIT_DIR="$O/kanit" node tools/kanit.mjs kos kb2c-yk-tam-ist-${r/:/-} -- python3 -I -B $MM/mutasyon.py ) > $O/kb2c-yk-tam-ist-${r/:/-}.out 2>&1
    yaz "kb2c-yk-tam-ist-$r çıkış $? · $(grep -m1 '\[kanit\]' $O/kb2c-yk-tam-ist-${r/:/-}.out | cut -c1-200)"
  done;;
esac
yaz "BİTTİ $1 yük $(cut -d' ' -f1-3 /proc/loadavg)"
