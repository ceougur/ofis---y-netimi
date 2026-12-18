#!/bin/bash
# P1 ailesi tam testindeki 7 kırmızı dosya: hangi paketten geldi? (t253-p1b-taban = P1'siz, p1b-taban2 = P1, p1c-taban = P1b2, p1d = P1c+P1d) — UTC, her ağaç kendi TMPDIR
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p1-kapi
F="test/banka-210-gg2-hiz.test.mjs test/banka-210-hiz-esdegerlik.test.mjs test/banka-210-kapi-plan.test.mjs test/birlesik-tur2-yaris-250.test.mjs test/iade-kapama-k1.test.mjs test/izt-izleyen-tur-250.test.mjs"
for w in p1d p1c-taban p1b-taban2 p1b-taban; do
  T=/tmp/claude-0/s/464153500745/scratchpad/tmp-yedi-$w; mkdir -p $T
  (cd /root/destek-ortam/ana-yk/$w && TMPDIR=$T bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $F > $O/yedi-$w.out 2>&1; echo "çıkış $?" >> $O/yedi-$w.out)
  echo "$(date -u +%H:%M:%S) $w · $(grep -E '^# (tests|pass|fail|cancelled)' $O/yedi-$w.out | tr '\n' ' ')" >> $O/yedi-ozet.txt
done
echo BITTI >> $O/yedi-ozet.txt
