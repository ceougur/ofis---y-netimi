#!/bin/bash
# son-o1 İş 5 — ayrı kopyada (git worktree, diskte) her mutant iki TZ'de yeni test dosyasıyla koşulur.
M=/root/destek-ortam/son-o1/mut
F=server/lib/devir/preflight.mjs
cd $M || exit 1
cp $F /root/destek-ortam/son-o1/mutasyon/preflight.orijinal.mjs || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/son-o1/tmp
for m in m1-azalis-kolu-yok m2-karsilanmis-da-durdurur m3-mahsupsuz-ay-yok-sayilir m4-onceki-yil-da-durdurur m5-tutar-ters-artti m6-esik-1-tl m7-K-sonrasi-mahsup-sayilmaz; do
  cp /root/destek-ortam/son-o1/mutasyon/preflight.orijinal.mjs $F
  python3 -I /root/destek-ortam/son-o1/mutasyon/mutantlar.py $m $F || { echo "$m UYGULANAMADI"; continue; }
  git diff --stat -- $F | tail -1
  for tz in UTC Europe/Istanbul; do
    t=${tz//\//-}
    TZ=$tz bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node --test test/devir-son-o1-kdv-azalis-252.test.mjs > /root/destek-ortam/son-o1/mutasyon/$m-$t.txt 2>&1
    echo "$m $t çıkış $? $(grep -E '^# (pass|fail|cancelled)' /root/destek-ortam/son-o1/mutasyon/$m-$t.txt | tr '\n' ' ') düşen: $(grep -E '^    not ok' /root/destek-ortam/son-o1/mutasyon/$m-$t.txt | sed -E 's/^    not ok [0-9]+ - (\([a-z0-9]+\)).*/\1/' | tr '\n' ' ')"
  done
done
cp /root/destek-ortam/son-o1/mutasyon/preflight.orijinal.mjs $F
git status -s
