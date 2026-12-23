#!/bin/bash
# Kullanım: yeni-tur.sh <kod adı: yeni|deneme> <etiket>   — elle kurulmuş aileler + h41 / h42 (üçü aynı anda)
K="$1"; E="$2"; cd "$(dirname "$0")" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul ONCELIK=3 YER_BEKLE=3000
kos() { local ad="$1"; shift; mkdir -p "tmp/$E-$ad"; TMPDIR="$PWD/tmp/$E-$ad" bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node "$@"; local c=$?; echo "$ad çıkış $c"; }
( kos d1 d.mjs "$K" devirli "cikti/d1-$E.json"; kos c1 c.mjs "$K" devirli "cikti/c1-$E.json"; kos e1 e.mjs "$K" devirli "cikti/e1-$E.json" ) &
( kos f1 f.mjs "$K" devirli "cikti/f1-$E.json"; kos dq d.mjs "$K" devirli "cikti/dq-$E.json" eskidevir; kos cq c.mjs "$K" devirli "cikti/cq-$E.json" eskidevir ) &
( kos h41 f.mjs "$K" devirli "cikti/h41-$E.json" 41:45; kos h42 f.mjs "$K" devirli "cikti/h42-$E.json" 42:45 ) &
wait
