#!/bin/bash
# 2.5.3 küçük tur 2 (yalnız test beklentisi: d5t3-001 + d5t2-v251 seçici [data-devir-yedek-adi] title — P3a; d5t3-b5 Fatura Tutarı 240 + tam satır eşitliği — P4b B 214).
# Yeni: kt2 ağacı (kod 72e090251 + değişen 3 test). Eski kırmızı: t253-taban (v2.5.2 kodu, P3a / P4b öncesi) + yeni test dosyaları.
D=/root/destek-ortam/ana-yk; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kt2; N=$D/kt2; E=$D/hiz-d3/kod-taban
[ "$(git -C $E rev-parse --short=9 HEAD)" = 2b3282a3a ] || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$D/tmp-kt2; mkdir -p $TMPDIR
T="test/e2e/senaryo-d5t3-001.mjs test/e2e/senaryo-d5t3-b5.mjs test/e2e/senaryo-d5t2-v251.mjs"
for f in $T; do cp $N/$f $E/$f || exit 1; done
yaz(){ echo "$(date -u +%H:%M:%S) $*" >> $O/ozet.txt; }
for k in yeni:$N eski:$E; do ad=${k%%:*}; R=${k#*:}
  for f in $T; do b=$(basename $f .mjs)
    ( cd $R && KANIT_DIR=$O/kanit bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1500 node tools/kanit.mjs kos kt2-$ad-$b -- node --disable-warning=ExperimentalWarning $f ) > $O/$ad-$b.out 2>&1
    yaz "$ad $b çıkış $? · $(grep '^\[kanit\] kt2' $O/$ad-$b.out | tail -1 | cut -c1-200) · ilk ✖: $(grep -m1 '✖\|✗' $O/$ad-$b.out | cut -c1-220)"
  done
done
git -C $E checkout -q -- test/e2e
yaz BİTTİ
