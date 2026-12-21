#!/bin/bash
# 2.5.3 G1 — yeni uçtan uca senaryo test/e2e/senaryo-g1-kart-253.mjs: yeni kod UTC (İstanbul liste-A'da) + ESKİ kod (t253-g1-taban; senaryo kopyalanmış) İstanbul —
# eski kodda kırmızı beklenir, NEDENİ okunur (ders 7 / 38). Senaryo başına sınır 1200 sn.
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1/e2e; Z=$O/ozet-kart.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/g1-e2e-tmp
mkdir -p $TMPDIR
: > $Z
for k in "yeni UTC" "eski Europe/Istanbul"; do
  a=${k%% *}; tz=${k#* }; S=/root/destek-ortam/ana-yk/g1-$a; n=$a-$(echo $tz | tr '/' '-')
  echo "$(date -u +%H:%M:%S) başla $n · $(git -C $S rev-parse --short=9 HEAD) · $(git -C $S status -s | tr '\n' ' ')" >> $Z
  mkdir -p /root/destek-ortam/ana-yk/g1-e2e-ekran/kart-$n
  (cd $S && DEPO=$S EKRAN_DIR=/root/destek-ortam/ana-yk/g1-e2e-ekran/kart-$n TZ=$tz bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/e2e/senaryo-g1-kart-253.mjs > $O/kart-$n.txt 2>&1); r=$?
  echo "$(date -u +%H:%M:%S) e2e senaryo-g1-kart-253 $n çıkış $r · $(tail -2 $O/kart-$n.txt | tr '\n' ' ' | cut -c1-180)" >> $Z
  git -C $S status -s > $O/kart-sonra-status-$n.txt
done
echo "$(date -u +%H:%M:%S) BİTTİ" >> $Z
cat $Z
