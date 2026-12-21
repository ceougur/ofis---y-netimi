#!/bin/bash
# dk-g1b B-1 ana oturum yeniden üretimi (ders 16): ajanın ekran betiği (okundu) AKAN=1 ILKVADE=2027-01-15, yeni (g1b) ve eski (g1-aday + G1b testleri) × iki TZ.
D=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1b/dkg1b-yeniden
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 AKAN=1 ILKVADE=2027-01-15
for ad in yeni eski; do [ $ad = yeni ] && R=/root/destek-ortam/ana-yk/g1b || R=/root/destek-ortam/ana-yk/g1b-eski
  for tz in Europe/Istanbul UTC; do t=${tz##*/}
    ( cd $R && TZ=$tz DEPO=$R CIKTI=$D/goruntu-$ad-$t timeout -k 5 600 node --disable-warning=ExperimentalWarning $D/c-ekran-dk.mjs ) > $D/b1-$ad-$t.json 2> $D/b1-$ad-$t.err; echo "$ad $t çıkış $?"
  done
done
git -C /root/destek-ortam/ana-yk/g1b status -s | grep -v node_modules; git -C /root/destek-ortam/ana-yk/g1b-eski status -s | grep -v node_modules | head
