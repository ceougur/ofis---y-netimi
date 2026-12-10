#!/bin/bash
# G1 kâhin / sürücü karşılaştırması: kahin.sh <ad: taban|sen> <ROOT> <TZ> — üç komut (test:kahin-cari, test:kahin-defter, test:surucu-muhasebe) kanit.mjs kos ile; çıktı /root/destek-ortam/g1/kanit.
AD="$1"; ROOT="$2"; Z="$3"; F=$(echo "$Z" | tr / -)
cd "$ROOT" || exit 1
export TZ="$Z" TMPDIR=/root/destek-ortam/g1/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=/root/destek-ortam/g1/kanit
for K in kahin-cari kahin-defter surucu-muhasebe; do
  node tools/kanit.mjs kos "g1-$AD-$K-$F" -- npm run -s "test:$K"
  echo "$AD $Z $K çıkış $?"
done
