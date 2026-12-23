#!/bin/bash
# kos.sh <yeni|eski> <sn> <betik> [arg...] — dk-yenile denetçisinin betikleri; yeni = d1t2-254, eski = birlesik7 (b7-eski)
D=/root/destek-ortam/254-hazirlik/dalga2/yenile/dk; cd $D || exit 1; mkdir -p $D/tmp-$1
case $1 in yeni) export AGAC=${YENI:-/root/destek-ortam/ana-yk/d1t2-254};; eski) export AGAC=/root/destek-ortam/ana-yk/b7-eski;; esac
export TMPDIR=$D/tmp-$1 HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul
sn=$2; shift 2
exec bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$sn" node --disable-warning=ExperimentalWarning "$@"
