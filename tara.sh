#!/bin/bash
# tara.sh <tohum> <adet> <yeni ağaç> <yeni etiket> — aynı tohumla eski (birlesik-254) ve yeni ağaç; sonra karsilastir.py. Çıktı: tarama-<tohum>-<etiket>.*
T=$1; N=$2; Y=$3; E=$4; D=/root/destek-ortam/254-hazirlik/dalga2; K=$D/ikikart; ESKI=/root/destek-ortam/ana-yk/birlesik-254
( TOHUM=$T ADET=$N SONUC=$K/tarama-$T-eski.json KOK=$ESKI CIKTI=tarama-$T-eski.out SURE=900 bash $D/kos.sh ikikart tarama-ikikart.mjs > /dev/null 2>&1 ) &
( TOHUM=$T ADET=$N SONUC=$K/tarama-$T-$E.json KOK=$Y CIKTI=tarama-$T-$E.out SURE=900 bash $D/kos.sh ikikart tarama-ikikart.mjs > /dev/null 2>&1 ) &
wait; tail -2 $K/tarama-$T-eski.out | cut -c1-400; tail -2 $K/tarama-$T-$E.out | cut -c1-400; python3 -I $K/karsilastir.py $K/tarama-$T-eski.json $K/tarama-$T-$E.json 14 | cut -c1-420
