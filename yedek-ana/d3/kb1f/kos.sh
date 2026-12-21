#!/bin/bash
# 2.5.3 KB-1f (cari kâhini bakımı 46, f73cd0280) ana oturum yeniden koşusu (ders 16, 38). Komutlar kb1f-rapor 'yeniden koşacağı komutlar' bölümünden.
D=/root/destek-ortam/ana-yk; AN=/home/user/ofis---y-netimi; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1f
C1=$D/kb1f; E1=$D/kb1f-eski; MC=test/bagimsiz/cari; KN=docs/kanit/2026-12-18
TD=$D/tmp-kb1f; mkdir -p "$TD" "$O"; export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9
[ -d $C1 ] || { git -C $AN worktree add -q --detach $C1 f73cd0280 && ln -s $AN/node_modules $C1/node_modules; } || exit 1
[ -f $E1/$MC/model.py ] || { mkdir -p $E1 && git -C $AN archive 064532442 $MC | tar -x -C $E1; } || exit 1
[ "$(git -C $C1 rev-parse --short=9 HEAD)" = f73cd0280 ] || { echo "HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
yaz() { echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
kos() { local ad=$1 tz=$2; shift 2
  ( cd "$C1" && TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  yaz "$ad TZ=$tz çıkış $? · $(grep -m1 '\[kanit\]' "$O/$ad.out" | cut -c1-200)"; }
duz() { local ad=$1 tz=$2; shift 2; ( cd "$C1" && TZ=$tz "$@" ) > "$O/$ad.txt" 2>&1; yaz "$ad TZ=$tz çıkış $? · $(tail -3 "$O/$ad.txt" | tr '\n' ' ' | cut -c1-220)"; }
yaz "BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)"
for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
  kos kb1f-yk-oz-$s $tz python3 -I -B $MC/oz-test.py
  duz kb1f-yk-mut-$s $tz python3 -I -B $KN/kb1f-yeni-mutant.py $MC/model.py $MC/senaryolar 497 498 424 441
  duz kb1f-yk-eski-$s $tz python3 -I -B $KN/kb1f-eski-kirmizi.py $E1/$MC/model.py $MC/senaryolar/d78-c5c-s-k3-2-geri-alinmamis-kilit-gunu.json $MC/senaryolar/k46-01-c5c-y46-1-geri-alma-sonra-ileri-alma-ic-ve-dis-bag.json
done
duz kb1f-yk-g3 UTC python3 -I -B $KN/kb1f-g3.py $E1/$MC/model.py $MC/model.py $MC/senaryolar $MC/uretici.py
for p in 1 2 3 4; do duz kb1f-yk-tam-utc-p$p UTC timeout 900 python3 -I -B $KN/kb1f-tam-mutasyon.py $MC/model.py $MC/senaryolar $MC/uretici.py $p 4; done
yaz "BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)"
