#!/bin/bash
# t253-p345: P5 testi iki TZ (yeni + eski t253-p2-brl kopyası); devir / kilit komşuları Europe/Istanbul (ders 10 / 60); kâhin cari + defter iki TZ
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p345
oz() { echo "$(date -u +%H:%M:%S) $1 çıkış $2 · $(grep -E '^# (tests|pass|fail|cancelled|skipped)' $3 | tr '\n' ' ')$(grep -m1 -E '^ÖZET' $3 | cut -c1-160)" >> $O/ozet.txt; }
for k in p34 p34-eski; do for tz in UTC Europe/Istanbul; do
  cd /root/destek-ortam/ana-yk/$k || exit 1; n=$k-${tz//\//-}
  TZ=$tz bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/devir-p5-ikinci-devir-253.test.mjs > $O/p5-$n.out 2>&1; oz "p5 $n" $? $O/p5-$n.out
done; done
cd /root/destek-ortam/ana-yk/p34 || exit 1
TZ=Europe/Istanbul bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(git ls-files 'test/devir*.test.mjs' 'test/*kilit*.test.mjs') > $O/komsu-IST.out 2>&1; oz "komşu devir+kilit IST" $? $O/komsu-IST.out
for tz in UTC Europe/Istanbul; do for kh in cari defter; do
  TZ=$tz bash /root/destek-ortam/yuk-kilit.sh npm run test:kahin-$kh > $O/kahin-$kh-${tz//\//-}.out 2>&1; oz "kâhin $kh $tz" $? $O/kahin-$kh-${tz//\//-}.out
done; done
