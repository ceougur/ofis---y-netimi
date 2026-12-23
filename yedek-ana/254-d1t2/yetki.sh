#!/bin/bash
# yetki.sh — d1t2-yetkisiz.mjs: y0 devirsiz · y1 bu turun kodu · b1 D1'in ilk turu (birlesik7) · e1 D1 öncesi · v1 2.5.3
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul; O=/root/destek-ortam/254-hazirlik/d1t2/cikti-yetki
bir() { export TMPDIR=/root/destek-ortam/254-hazirlik/d1t2/tmp/yetki-$1; mkdir -p $TMPDIR; KOK=$2 DEVIRLI=$3 timeout -k 5 200 node --no-warnings /root/destek-ortam/254-hazirlik/dalga1/para/d1t2-yetkisiz.mjs > $O/$1.txt 2>&1; echo "$1 çıkış $?"; rm -rf "$TMPDIR"; }
A=/root/destek-ortam/ana-yk
bir y0 $A/d1t2-254 0 & bir y1 $A/d1t2-254 1 & wait; bir b1 $A/b7-eski 1 & bir e1 /root/destek-ortam/dk-d1/eski 1 & wait; bir v1 $A/son3 1
for f in y0 y1 b1 e1 v1; do echo "== $f"; cut -c1-1500 $O/$f.txt | tail -6; done
