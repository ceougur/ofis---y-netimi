#!/bin/bash
# Birleşik tur K — mutasyon koşusu. Kullanım: mut.sh <TZ> <mutant...>
# Her mutant: kopyada uygula → d81 testi + kilit ailesi iade testleri → geri al. Çıktı: /root/destek-ortam/birlesik-k/mut-out/<mutant>-<tz>.out
M=/root/destek-ortam/birlesik-k/mut
Z=$1; shift
n=$(echo "$Z" | cut -c1-3 | tr 'A-Z' 'a-z')
mkdir -p /root/destek-ortam/birlesik-k/mut-out
for m in "$@"; do
  git -C "$M" checkout -q -- server || exit 1
  python3 -I /root/destek-ortam/birlesik-k/mutant.py "$M" "$m" || exit 1
  timeout -k 5 900 bash /root/destek-ortam/birlesik-k/kos.sh "$M" "birlesik-k-mut-$m-$n" "$Z" node --test test/kta2-d81-iade-bag-252.test.mjs test/kilit4b4-iade-kart-252.test.mjs test/kilit4b3-iade-kart-252.test.mjs test/kilit4b2-iade-mahsup-252.test.mjs > "/root/destek-ortam/birlesik-k/mut-out/$m-$n.out" 2>&1
  echo "$m $Z çıkış $? :: $(grep '^\[kanit\] birlesik' "/root/destek-ortam/birlesik-k/mut-out/$m-$n.out" | cut -c1-200)"
done
git -C "$M" checkout -q -- server
git -C "$M" status -s | head -3
