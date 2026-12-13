#!/bin/bash
# 2.5.3 KB-1e (cari kâhini bakımı 45, 064532442) ana oturum yeniden koşusu (ders 16, 38). Komutlar kb1e-rapor 'yeniden koşacağı komutlar' bölümünden.
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1e
C1=$D/kb1e; E1=$D/kb1e-eski; MC=test/bagimsiz/cari; KN=docs/kanit/2026-12-13
TD=$D/tmp-kb1e; mkdir -p "$TD" "$O"; export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9
[ -d $C1 ] || { git -C $AN worktree add -q --detach $C1 064532442 && ln -s $AN/node_modules $C1/node_modules; } || exit 1
[ -f $E1/$MC/model.py ] || { mkdir -p $E1 && git -C $AN archive 8d7e09aef $MC | tar -x -C $E1; } || exit 1
[ "$(git -C $C1 rev-parse --short=9 HEAD)" = 064532442 ] || { echo "HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
kos() { local ad=$1 tz=$2; shift 2
  ( cd "$C1" && TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  yaz "$ad TZ=$tz çıkış $? · $(grep -m1 '\[kanit\]' "$O/$ad.out" | cut -c1-200)"; }
duz() { local ad=$1 tz=$2; shift 2; ( cd "$C1" && TZ=$tz "$@" ) > "$O/$ad.txt" 2>&1; yaz "$ad TZ=$tz çıkış $? · $(tail -3 "$O/$ad.txt" | tr '\n' ' ' | cut -c1-220)"; }
yaz "BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)"
for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
  kos kb1e-yk-oz-$s $tz python3 -I -B $MC/oz-test.py
  duz kb1e-yk-mut-$s $tz python3 -I -B $KN/kb1e-yeni-mutant.py $MC/model.py $MC/senaryolar 496 494 495
  duz kb1e-yk-eski-$s $tz python3 -I -B $KN/kb1e-eski-kirmizi.py $E1/$MC/model.py $MC/senaryolar/k44-01-c5c-ks43-2-iade-iptal-baska-acik-borc.json $MC/senaryolar/k45-01-c5c-ks44-1-iade-iptal-kart-disi-pay-avans-karta-doner.json
done
duz kb1e-yk-g3 UTC python3 -I -B $KN/kb1e-g3.py $E1/$MC/model.py $MC/model.py $MC/senaryolar $MC/uretici.py
for p in 1 2 3 4; do duz kb1e-yk-tam-utc-p$p UTC timeout 900 python3 -I -B $KN/kb1e-tam-mutasyon.py $MC/model.py $MC/senaryolar $MC/uretici.py $p 4; done
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)"
