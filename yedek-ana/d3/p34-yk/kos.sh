#!/bin/bash
# P4a + P3b birleşim adayı t253-p34 (a6026ada0): değişen / yeni testler iki TZ; eski kod (t253-p2-brl kopyası + YENİ testler) iki TZ; e2e kilit iletileri + gg244.
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p34-yk
T="test/birlesik-d-ktb-supheli-252.test.mjs test/devir-d3-kural.test.mjs test/devir-d3-plan.test.mjs test/devir-d4a8-kdv-mahsup.test.mjs test/devir-d4a9-ileti.test.mjs test/devir-d4a9-kdv-ileti.test.mjs test/devir-ktb-sirayla-mahsup.test.mjs test/devir-p2-kdv-yil-siniri-253.test.mjs test/devir-p2b-kdv-k2-253.test.mjs test/devir-p2c-kdv-acilis-253.test.mjs test/devir-p4a-yaslandirma-253.test.mjs test/devir-son-o1-kdv-azalis-252.test.mjs test/fatura-244-numara-tarih-onay.test.mjs test/kilit-iletileri-p3b-253.test.mjs test/kta2-kdv-mahsup-sonrasi-252.test.mjs test/silinenler-donem-kilidi-244.test.mjs "
for kopya in p34 p34-eski; do
  cd /root/destek-ortam/ana-yk/$kopya || exit 1
  for tz in UTC Europe/Istanbul; do
    n=$kopya-${tz//\//-}
    TZ=$tz bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $T > $O/birim-$n.out 2>&1
    echo "$(date -u +%H:%M:%S) birim $n çıkış $? · $(grep -E '^# (tests|pass|fail|cancelled|skipped)' $O/birim-$n.out | tr '\n' ' ')" >> $O/ozet.txt
    for e in senaryo-kilit-iletileri-253 gg244-numara-tarih-onay; do
      TZ=$tz timeout 1500 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/e2e/$e.mjs > $O/e2e-$e-$n.out 2>&1
      echo "$(date -u +%H:%M:%S) e2e $e $n çıkış $? · $(tail -3 $O/e2e-$e-$n.out | tr '\n' ' ' | cut -c1-200)" >> $O/ozet.txt
    done
  done
done
