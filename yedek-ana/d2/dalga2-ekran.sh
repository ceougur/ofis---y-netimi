#!/bin/bash
# DALGA 2 EKRAN YÜRÜYÜŞÜ + CI DIŞI SENARYOLARIN ANA OTURUM KOŞUSU (09.12.2026; anayasa 'kalite çıtası', şikâyet 1, ders 8 / 57).
# Aday t252-d2b (/dev/shm/d2b). Her senaryo EKRAN_DIR ile koşar; ana oturum görüntülere BAKAR (DEVİR NEDEN DURDU cümleleri, KDV Mahsup Fişi cümlesinin stili).
# Yük koşusudur (yuk-kilit.sh). Çalıştır: bash dalga2-ekran.sh <TZ> <senaryo...>   (ekran-kdv için senaryo adı 'ekran-kdv')
Z=$1; shift
R=/dev/shm/d2b; S=/tmp/claude-0/s/464153500745/scratchpad/d2/ekran; B=/dev/shm/ana-yedek/yedek-ana/d2
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 D5_V251=/dev/shm/d2-v251 LANG=tr_TR.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/d2-ekran-tmp
mkdir -p $S/kanit /dev/shm/d2-ekran-tmp || exit 1
cd $R || exit 1
for f in "$@"; do
  E=$S/$f-${Z//\//_}; mkdir -p $E
  if [ "$f" = ekran-kdv ]; then
    TZ=$Z bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node $B/ekran-kdv.mjs $R $E > $E/kos.log 2>&1
  else
    dosya=test/e2e/senaryo-$f.mjs; [ -f $dosya ] || dosya=test/e2e/$f.mjs
    TZ=$Z KANIT_DIR=$S/kanit EKRAN_DIR=$E CIKTI=$E/cikti.json bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 \
      node tools/kanit.mjs kos "d2-ekran-$f-${Z//\//_}" -- node $dosya > $E/kos.log 2>&1
  fi
  echo "$f $Z çıkış $? $(date -u +%H:%M:%S) · $(tail -3 $E/kos.log | tr '\n' ' ' | cut -c1-240)"
done
