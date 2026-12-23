#!/bin/bash
# mutant2.sh [adlar…] — iki kart, Devri Yenile (iadeli fatura) ve yaşlandırma / nakit akışı düzeltmelerinin mutasyonları (ders 7). Özet: cikti-m/ozet2.txt
D=/root/destek-ortam/254-hazirlik/d1t2; M=/root/destek-ortam/ana-yk/d1t2-mut; mkdir -p $D/cikti-m
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul}
for m in ${*:-$(python3 -I $D/mutant2.py x liste)}; do
  git -C $M checkout -q -- server || exit 1
  t=$(python3 -I $D/mutant2.py $M $m) || { echo "$m YAMA TUTMADI: $t" | tee -a $D/cikti-m/ozet2.txt; continue; }
  export TMPDIR=$D/tmp/m-$m; mkdir -p $TMPDIR
  (cd $M && bash /root/destek-ortam/yuk-yer.sh timeout -k 5 400 node --test --test-reporter=tap $t > $D/cikti-m/$m.txt 2>&1); k=$?
  r=$(grep -E "^# fail " $D/cikti-m/$m.txt | tail -1 | tr -dc 0-9); g=$(grep -E "^# pass " $D/cikti-m/$m.txt | tail -1 | tr -dc 0-9)
  echo "$m çıkış $k geçen ${g:-?} düşen ${r:-?} | $(grep -E "^\s*not ok" $D/cikti-m/$m.txt | sed 's/^ *not ok [0-9]* - //' | head -6 | cut -c1-60 | tr '\n' ';')" | tee -a $D/cikti-m/ozet2.txt
  rm -rf "$D/tmp/m-$m"
done
git -C $M checkout -q -- server
