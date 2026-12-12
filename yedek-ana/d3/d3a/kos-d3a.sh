#!/bin/bash
# 2.5.3 Dalga 0 birleşik sınama ağacı d3a = t253-taban + P0 + P3a + P4b (üçü ayrı program dosyalarına dokunuyor — çakışma yok).
# Ana oturumun dar yeniden koşusu (ders 16): yeni testler iki TZ (birleşik ağaçta), eski kod kırmızısı (t253-taban + yeni test; NEDEN okunur — ders 38, 51),
# P3a ekran senaryosu iki TZ + eski kodda kırmızı sayısı, kâhin ↔ program (birleşik ağaç; P0 para çekirdeğine dokunuyor).
# Kullanım: bash kos-d3a.sh <kur|yk|eski|e2e|kahin>   — her adım tools/kanit.mjs kos ile; ham çıktı bu klasöre, özet ozet.txt.
D=/root/destek-ortam/ana-yk; K=$D/d3a; E0=$D/p0-eski; E3=$D/p3a-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/d3a
R=/home/user/ofis---y-netimi
export HUKUK_LICENSE_URL=http://127.0.0.1:9
T0="test/p0-kilit-artimli-253.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/ud4586e-kilit-kaydi-252.test.mjs"
T3=test/devir-p3a-rapor-253.test.mjs
T4="test/p4b-devirli-raporlar-253.test.mjs test/donmus-defter-250.test.mjs"
S3=test/e2e/senaryo-p3a-devir-253.mjs
mkdir -p "$O"
kos() { # $1 klasör  $2 ad  $3 TZ  geri kalan: komut
  local k=$1 ad=$2 tz=$3; shift 3
  ( cd "$k" && TMPDIR=$O/tmp TZ=$tz node tools/kanit.mjs kos "$ad" -- "$@" ) > "$O/$ad.out" 2>&1
  local c=$?; echo "$(date -u +%H:%M:%S) $ad TZ=$tz çıkış $c" >> "$O/ozet.txt"
  cp -f "$k"/docs/kanit/*/"$ad".* "$O/" 2>/dev/null
  return 0
}
mkdir -p "$O/tmp"
case "$1" in
  kur)
    git -C $R fetch -q origin claude/ajan-253-p0 claude/ajan-253-p3a claude/ajan-253-p4b || exit 1
    for b in p0 p3a p4b; do echo "$b $(git -C $R rev-parse origin/claude/ajan-253-$b)" >> $O/ozet.txt; done
    [ -e $K ] && { echo "d3a zaten var" >> $O/ozet.txt; exit 1; }
    git -C $R worktree add -q --detach $K t253-taban || exit 1
    for b in p0 p3a p4b; do
      git -C $K -c user.name=Claude -c user.email=noreply@anthropic.com merge -q --no-edit origin/claude/ajan-253-$b \
        || { echo "BİRLEŞİM ÇAKIŞTI: $b" >> $O/ozet.txt; git -C $K merge --abort; exit 1; }
    done
    ln -s $R/node_modules $K/node_modules
    echo "d3a HEAD $(git -C $K rev-parse HEAD)" >> $O/ozet.txt
    git -C $K diff --stat t253-taban HEAD -- server client >> $O/ozet.txt
    for e in $E0 $E3; do
      [ -e $e ] || { git -C $R worktree add -q --detach $e t253-taban && ln -s $R/node_modules $e/node_modules; } || exit 1
    done
    cp -f $K/test/p0-kilit-artimli-253.test.mjs $E0/test/ && cp -f $K/$T3 $E3/$T3 || exit 1
    echo "eski kopyalar hazır (t253-taban + yeni test)" >> $O/ozet.txt ;;
  yk)
    kos $K d3a-p0-utc UTC node --test $T0
    kos $K d3a-p0-ist Europe/Istanbul node --test $T0
    kos $K d3a-p3a-utc UTC node --test $T3
    kos $K d3a-p3a-ist Europe/Istanbul node --test $T3
    kos $K d3a-p4b-utc UTC node --test $T4
    kos $K d3a-p4b-ist Europe/Istanbul node --test $T4 ;;
  eski)
    kos $E0 d3a-p0-eski-utc UTC node --test test/p0-kilit-artimli-253.test.mjs
    kos $E0 d3a-p0-eski-ist Europe/Istanbul node --test test/p0-kilit-artimli-253.test.mjs
    kos $E3 d3a-p3a-eski-utc UTC node --test $T3
    kos $E3 d3a-p3a-eski-ist Europe/Istanbul node --test $T3 ;;
  e2e)
    export LANG=tr_TR.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
    mkdir -p $O/ekran-yeni-utc $O/ekran-yeni-ist $O/ekran-eski
    EKRAN_DIR=$O/ekran-yeni-utc kos $K d3a-e2e-p3a-utc UTC node $S3
    EKRAN_DIR=$O/ekran-yeni-ist kos $K d3a-e2e-p3a-ist Europe/Istanbul node $S3
    DEPO=$E3 EKRAN_DIR=$O/ekran-eski kos $K d3a-e2e-p3a-eski-utc UTC node $S3 ;;
  kahin)
    kos $K d3a-kahin-cari Europe/Istanbul npm run test:kahin-cari
    kos $K d3a-surucu-muhasebe Europe/Istanbul npm run test:surucu-muhasebe
    kos $K d3a-kahin-defter Europe/Istanbul npm run test:kahin-defter ;;
  *) echo "kullanım: kur|yk|eski|e2e|kahin"; exit 2 ;;
esac
