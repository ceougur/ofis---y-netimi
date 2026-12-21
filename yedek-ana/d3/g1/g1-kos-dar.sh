#!/bin/bash
# 2.5.3 G1 — G1'in yeni (5) ve değişen (7) düğüm testleri: yeni kodda iki TZ (ders 22), eski kodda (taban + yeni testler) iki TZ — eski kod kırmızısının NEDENİ okunur (ders 7 / 38).
Y=/root/destek-ortam/ana-yk/g1-yeni; E=/root/destek-ortam/ana-yk/g1-eski; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1
L="test/g1-iade-kapanan-253.test.mjs test/g1-kalan-eki-253.test.mjs test/g1-kart-notlari-253.test.mjs test/g1-pos-iade-kalan-253.test.mjs test/g1-tahsilat-siniri-253.test.mjs test/kilit4b3-iade-kart-252.test.mjs test/p1-devirli-253.test.mjs test/p1c-b259-devirli-253.test.mjs test/ud4586b-iade-kart-252.test.mjs test/ud4586c-devirli-iade-252.test.mjs test/ud4586d-kilit-degisimi-252.test.mjs test/ud4586e-kilit-kaydi-252.test.mjs"
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
for k in yeni eski; do
  [ $k = yeni ] && A=$Y || A=$E
  for tz in UTC Europe/Istanbul; do
    n=$(echo $tz | tr '/' '-')
    (cd $A && TZ=$tz bash /root/destek-ortam/yuk-kilit.sh timeout -k 10 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 --test-reporter=tap $L > $O/dar-$k-$n.txt 2>&1; echo "exit=$?" >> $O/dar-$k-$n.txt)
    echo "== $k $tz: $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $O/dar-$k-$n.txt | tr '\n' ' ') $(tail -1 $O/dar-$k-$n.txt)"
  done
done
git -C $Y status -s > $O/dar-sonra-status-yeni.txt; git -C $E status -s > $O/dar-sonra-status-eski.txt
echo "--- yeni ağaç sonra:"; cat $O/dar-sonra-status-yeni.txt; echo "--- eski ağaç sonra:"; cat $O/dar-sonra-status-eski.txt
