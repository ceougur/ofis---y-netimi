#!/bin/bash
# 2.5.3 KB-1c (cari kâhini bakım 43) ana oturum yeniden koşusu (ders 16): kopya /root/destek-ortam/ana-yk/kb1c = 22cd50715 (claude/ajan-253-kb1c ucu);
# eski kâhin = bakım 42 (git archive afbdac74d test/bagimsiz/cari → ana-yk/kb1c-eski). Komutlar KB-1c raporunun 'Ana oturumun yeniden koşacağı komutlar' bölümünden.
# Kullanım: bash /root/destek-ortam/yuk-kilit.sh bash kos-kb1c.sh <ana|tam>
D=/root/destek-ortam/ana-yk; K=$D/kb1c; E=$D/kb1c-eski/test/bagimsiz/cari; AN=/home/user/ofis---y-netimi
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kb1c; A=docs/kanit/2026-12-12
TD=$D/tmp-kb1c; mkdir -p "$TD" "$O"
export TMPDIR=$TD HUKUK_LICENSE_URL=http://127.0.0.1:9
[ -d $K ] || { git -C $AN worktree add -q --detach $K 22cd50715 && ln -s $AN/node_modules $K/node_modules; } || exit 1
[ -f $E/model.py ] || { mkdir -p $D/kb1c-eski && git -C $AN archive afbdac74d test/bagimsiz/cari | tar -x -C $D/kb1c-eski; } || exit 1
kos() { local ad=$1 tz=$2; shift 2
  ( cd "$K" && TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c · $(grep -m1 '\[kanit\]' "$O/$ad.out" | cut -c1-200)" >> "$O/ozet.txt"; return 0; }
[ "$(git -C $K rev-parse HEAD)" = "22cd50715737cff6bd68d820c8ce64f7fe76faba" ] || { echo "kb1c HEAD beklenen değil" >> $O/ozet.txt; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLA $* yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
case "$1" in
ana)
  LISTE=$(cd $K && ls test/bagimsiz/cari/senaryolar/k42-03-*.json test/bagimsiz/cari/senaryolar/k43-0[1-4]-*.json)
  [ "$(echo "$LISTE" | wc -l)" = "5" ] || { echo "senaryo sayısı 5 değil" >> $O/ozet.txt; exit 1; }
  kos kb1c-yk-oz-utc UTC python3 -I -B test/bagimsiz/cari/oz-test.py
  kos kb1c-yk-oz-ist Europe/Istanbul python3 -I -B test/bagimsiz/cari/oz-test.py
  for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
    kos kb1c-yk-mut-$s $tz python3 -I -B $A/kb1c-yeni-mutant.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar 491 492 493 486 484 489 490 478
    kos kb1c-yk-eski-$s $tz python3 -I -B $A/kb1c-eski-kirmizi.py $E/model.py $LISTE
  done
  ( cd $K && TZ=UTC python3 -I -B $A/kb1c-g3.py $E/model.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py > $O/kb1c-yk-g3.txt 2>&1
    echo "$(date -u +%H:%M:%S) kb1c-yk-g3 çıkış $? (döküm elle okunur)" >> $O/ozet.txt ) ;;
tam)
  for P in 1 2 3 4 5 6 7 8 9 10 11 12; do
    kos kb1c-yk-tam-utc-p$P UTC timeout -k 5 900 python3 -I -B $A/kb1c-tam-mutasyon.py test/bagimsiz/cari/model.py test/bagimsiz/cari/senaryolar test/bagimsiz/cari/uretici.py $P 12
  done ;;
*) echo "kip: ana | tam" >> $O/ozet.txt; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $* yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
