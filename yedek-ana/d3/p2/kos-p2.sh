#!/bin/bash
# 2.5.3 P2 yeniden koşusu (ana oturum; ders 16, 38, 51). Sınama ağacı ana-yk/p2-yk = P2 yedek dalı ucu 6ef66b7cc (taban t253-d3e; son kod 2926fd89c + abc4d4d42).
# Kullanım: bash kos-p2.sh <yeni|eski|mutant|hepsi>   — her adım tools/kanit.mjs kos ile; kanıt KANIT_DIR=$O/kanit; özet $O/ozet.txt.
#   yeni  : UTC 4 dosya + İstanbul 12 dosya (P2 raporu §18).
#   eski  : ayrı kopya p2-eski @ t253-d3e + P2'nin 12 test dosyası + test/fixtures/p2-v252 (ders 51: değişen beklentiler de eski kopyaya); iki TZ — kırmızının NEDENİ okunur.
#   mutant: ayrı kopya p2-mut @ 6ef66b7cc; ajanın mutantlar.py'si (a a2 b c d e f: 3 dosya; g h: 3 + 8 KDV Özeti; i: 3 + kayitsiz-atlama).
D=/root/destek-ortam/ana-yk; K=$D/p2-yk; A=/home/user/ofis---y-netimi
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p2
export HUKUK_LICENSE_URL=http://127.0.0.1:9
TD=$D/tmp-p2
mkdir -p "$TD" "$O/kanit"
UC="test/devir-p2-kdv-yil-siniri-253.test.mjs test/devir-son-o1-kdv-azalis-252.test.mjs test/kta2-kdv-mahsup-sonrasi-252.test.mjs test/son-mm1-ileti.test.mjs"
OZ="test/c7b-kdv-donemi-250.test.mjs test/kdv-ozeti-karma-251.test.mjs test/kdv-ozeti-kayitsiz-atlama-252.test.mjs test/kdv-ozeti-kayitsiz-ay-251.test.mjs test/kdv-ozeti-mahsup-sonrasi-251.test.mjs test/kdv-ozeti-s4-guncel-degil-251.test.mjs test/kdv-ozeti-uyusmazlik-yonu-251.test.mjs test/kdv-ozeti-rastgele-251.test.mjs"
kos() { # $1 kök  $2 ad  $3 TZ  geri kalan: komut
  local kok=$1 ad=$2 tz=$3; shift 3
  ( cd "$kok" && TMPDIR=$TD TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c · $(tail -1 "$O/$ad.out" | cut -c1-160)" >> "$O/ozet.txt"
  return 0
}
agac() { # $1 yol  $2 commit
  [ -d "$1" ] || { git -C $A worktree add -q --detach "$1" "$2" && ln -s $A/node_modules "$1/node_modules"; } || exit 1
}
yeni() {
  agac $K 6ef66b7cc
  kos $K p2-yeni-utc UTC node --test $UC
  kos $K p2-yeni-ist Europe/Istanbul node --test $UC $OZ
}
eski() {
  local E=$D/p2-eski
  agac $E t253-d3e
  for f in $UC $OZ; do cp "$K/$f" "$E/$f" || exit 1; done
  mkdir -p $E/test/fixtures/p2-v252 && cp $K/test/fixtures/p2-v252/* $E/test/fixtures/p2-v252/ || exit 1
  kos $E p2-eski-d3e-utc UTC node --test $UC $OZ
  kos $E p2-eski-d3e-ist Europe/Istanbul node --test $UC $OZ
}
mutant() {
  local M=$D/p2-mut
  agac $M 6ef66b7cc
  cp $K/docs/kanit/2026-12-12/p2-mutant-betik-mutantlar.py.txt $TD/mutantlar.py || exit 1
  for m in a a2 b c d e f g h i; do
    git -C $M checkout -q -- server/lib/vat-carry.mjs server/lib/devir/preflight.mjs server/routes/tax.mjs || exit 1
    ( cd $M && python3 -I -c "
import sys; sys.path.insert(0, '$TD'); from mutantlar import M
f, a, b = M['$m']; s = open(f, encoding='utf-8').read(); assert s.count(a) == 1, ('$m', s.count(a)); open(f, 'w', encoding='utf-8').write(s.replace(a, b))" ) || { echo "$(date -u +%H:%M:%S) mutant $m UYGULANAMADI" >> $O/ozet.txt; continue; }
    echo "uygulandı $m" >> $O/ozet.txt
    case $m in g|h) EK="$OZ";; i) EK="test/kdv-ozeti-kayitsiz-atlama-252.test.mjs";; *) EK="";; esac
    kos $M p2-mutant-$m UTC node --test test/devir-p2-kdv-yil-siniri-253.test.mjs test/devir-son-o1-kdv-azalis-252.test.mjs test/kta2-kdv-mahsup-sonrasi-252.test.mjs $EK
  done
  git -C $M checkout -q -- server/lib/vat-carry.mjs server/lib/devir/preflight.mjs server/routes/tax.mjs
}
echo "$(date -u +%H:%M:%S) BAŞLA $1 yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
case $1 in
  yeni) yeni;; eski) eski;; mutant) mutant;;
  hepsi) yeni; eski; mutant;;
  *) echo "kip: yeni | eski | mutant | hepsi"; exit 1;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $1 yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
