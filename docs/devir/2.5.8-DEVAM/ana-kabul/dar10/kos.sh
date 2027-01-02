#!/bin/bash
# İnceleme betiği koşucusu: bash kos.sh <paket> <betik.mjs | test dosyası> [argümanlar…]   (İstanbul saati için önüne TZ=Europe/Istanbul)
# Aynı anda koşan inceleme betiği sınırlıdır: makinenin yüküne göre 1–3 yer; ortak ağacın tam testi sürerken en çok 2. Yer yoksa en çok 80 sn bekler, sonra 75 ile çıkar.
D=/tmp/claude-0/s/464153500745/scratchpad/kabul258/dar10; O=/root/destek-ortam
P=$1; shift; [ -d "$D/$P/tmp" ] || { echo "paket klasörü yok: $D/$P/tmp"; exit 64; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=C.UTF-8 TZ=${TZ:-UTC} TMPDIR=$D/$P/tmp
Y=$(cut -d. -f1 /proc/loadavg); N=3; [ "$Y" -ge 5 ] && N=2; [ "$Y" -ge 7 ] && N=1; [ -e $O/tam-npm-test.lock ] && { flock -n -s $O/tam-npm-test.lock true || { [ $N -gt 2 ] && N=2; }; }
case "$1" in *.test.mjs) T="--test --test-reporter=spec";; *) T="";; esac
for t in $(seq 1 20); do
  for i in $(seq 1 $N); do
    exec {k}>"$O/dar4-yer-$i.lock"
    if flock -n $k; then
      YUK_KILIT_BEKLE=60 bash $O/yuk-kilit.sh nice -n 10 timeout 300 node --no-warnings $T "$@" {k}>&-
      c=$?; echo "[kos] çıkış $c"; exit $c
    fi
    exec {k}>&-
  done
  sleep 4
done
echo "[kos] YER YOK (80 sn beklendi): okumaya devam edin, sonra yeniden deneyin"; exit 75
