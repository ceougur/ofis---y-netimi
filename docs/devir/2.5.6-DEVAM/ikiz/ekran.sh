#!/bin/bash
# ekran.sh <senaryo> : aynı senaryo 2.5.5'in ekranında ve yeni ekranda, sırayla; veri tabanları dökülür
D=/root/destek-ortam/ana-ekran/ikiz; s=$1
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=C.UTF-8
for y in eski yeni; do
  [ $y = eski ] && A=/root/destek-ortam/ana-yk/tasarim-255 || A=/root/destek-ortam/ana-ekran/aday3
  H=$D/ekran/$s/$y; mkdir -p $H
  (cd $A && IKIZ_HEDEF=$H timeout 1500 node --import $D/dok.mjs test/e2e/$s.mjs > $H/cikti.txt 2>&1; echo "$s $y cikis $? $(ls $H/*.json 2>/dev/null | wc -l) döküm · $(grep -E 'geçti|başarı|kaldı|PASS|OK' $H/cikti.txt | tail -1 | cut -c1-120)")
done
