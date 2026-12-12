#!/bin/bash
# 2.5.3 P1 yeniden koşusu (ana oturum; ders 16, 38, 51). Sınama ağacı d3f = 8fe723bc3 (çalışma dalı; kodu t253-d3e) + P1 (d1a8a0c15)
# → 567a44fbc (YEREL commit; yeniden kurmak: git worktree add --detach <yol> 8fe723bc3 && git merge --no-ff d1a8a0c15).
# Kullanım: bash kos-p1.sh <yeni|eski|mutant|kahin|hepsi>   — her adım tools/kanit.mjs kos ile; kanıt KANIT_DIR=$O/kanit; özet $O/ozet.txt.
#   yeni  : P1'in 6 yeni test dosyası + BEKLENTİ BİLEREK DEĞİŞTİ 9 dosya + p0-kilit-artimli (uyarlandı), iki TZ.
#   eski  : ayrı kopya p1-eski @ t253-d3e (P1'in tabanı d3d ile aynı sunucu kodu) + YALNIZ 6 yeni test dosyası; iki TZ — kırmızının NEDENİ okunur.
#   mutant: ayrı kopya p1-mut @ 567a44fbc; ajanın mutant betiği (a b c d1 d2 e f g h n3), her mutantta 6 yeni dosya (n3'e ajanın iki komşusu); n3 eşdeğer → yeşil beklenir.
#   kahin : cari kâhini ↔ program UTC (olağan) + yapım listesi yeniden üretimi İstanbul (P1'in 7 kaydı kapanmalı) + defter kâhini İstanbul.
D=/root/destek-ortam/ana-yk; K=$D/d3f; A=/home/user/ofis---y-netimi
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/d3f
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
TD=$D/tmp-d3f
mkdir -p "$TD" "$O/kanit"
YENI="test/p1-devirli-253.test.mjs test/p1-goc68-253.test.mjs test/p1-iade-kesim-kaydi-253.test.mjs test/p1-komsu-hucre-253.test.mjs test/p1-motor-k8-253.test.mjs test/p1-v251-karsilastirma-253.test.mjs"
UYG="test/devir-d4a1-goc.test.mjs test/devir-d4a2-goc.test.mjs test/devir-d4a6-v251-zincir.test.mjs test/devir-d4c3-v251.test.mjs test/devir-ktapos2-goc.test.mjs test/donmus-defter-250.test.mjs test/donmus-defter-yasam-250.test.mjs test/kural-farki-kapi-disi-250.test.mjs test/t3hiz-esdegerlik-250.test.mjs test/p0-kilit-artimli-253.test.mjs"
kos() { # $1 kök  $2 ad  $3 TZ  geri kalan: komut
  local kok=$1 ad=$2 tz=$3; shift 3
  ( cd "$kok" && TMPDIR=$TD TZ=$tz KANIT_DIR="$O/kanit" node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c · $(tail -1 "$O/$ad.out" | cut -c1-160)" >> "$O/ozet.txt"
  return 0
}
yeni() {
  for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
    kos $K p1-yeni-$s $tz node --test $YENI
    kos $K p1-uyg-$s $tz node --test $UYG
  done
}
eski() {
  local E=$D/p1-eski
  if [ ! -d $E ]; then git -C $A worktree add -q --detach $E t253-d3e && ln -s $A/node_modules $E/node_modules || return 1; fi
  for f in $YENI; do cp -f $K/$f $E/$f || return 1; done
  for tz in UTC Europe/Istanbul; do s=$( [ $tz = UTC ] && echo utc || echo ist )
    kos $E p1-eski-d3e-$s $tz node --test $YENI
  done
}
mutant() {
  local M=$D/p1-mut
  if [ ! -d $M ]; then git -C $A worktree add -q --detach $M 567a44fbc && ln -s $A/node_modules $M/node_modules || return 1; fi
  for m in a b c d1 d2 e f g h n3; do
    git -C $M checkout -q -- server test || return 1
    if ! python3 -I $K/docs/kanit/2026-12-12/p1-mutant-uygula.py $M $m >> $O/ozet.txt 2>&1; then echo "$(date -u +%H:%M:%S) mutant $m UYGULANAMADI" >> $O/ozet.txt; continue; fi
    ek=""; [ $m = n3 ] && ek="test/kilit4b4-iade-kart-252.test.mjs test/kilit4b3-iade-kart-252.test.mjs"
    kos $M p1-mutant-$m UTC node --test $YENI $ek
  done
  git -C $M checkout -q -- server test
}
kahin() {
  kos $K d3f-kahin-cari-utc UTC npm run -s test:kahin-cari
  git -C $K show HEAD:test/bagimsiz/cari/YAPIM-ASAMASI.json > $O/yapim-eski.json || return 1
  kos $K d3f-kahin-cari-yapim Europe/Istanbul node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz
  cp -f $K/test/bagimsiz/cari/YAPIM-ASAMASI.json $O/yapim-yeni.json
  kos $K d3f-kahin-defter Europe/Istanbul npm run -s test:kahin-defter
}
echo "$(date -u +%H:%M:%S) BAŞLA $1 yük $(cut -d' ' -f1-3 /proc/loadavg) HEAD $(git -C $K rev-parse --short HEAD)" >> $O/ozet.txt
case "$1" in
  yeni) yeni ;; eski) eski ;; mutant) mutant ;; kahin) kahin ;;
  hepsi) yeni; eski; mutant; kahin ;;
  *) echo "kip: yeni | eski | mutant | kahin | hepsi"; exit 1 ;;
esac
echo "$(date -u +%H:%M:%S) BİTTİ $1 yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ozet.txt
