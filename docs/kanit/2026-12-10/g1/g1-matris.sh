#!/bin/bash
# G1 okuma matrisi: g1-matris.sh <ad> <ROOT> <TZ> <çıktı> — dört sınıf dosyası (G1 'ikisi de içeride', (a), (b), kilitsiz) ROOT kodunda TZ'de g1-oku.mjs ile okunur.
AD="$1"; ROOT="$2"; Z="$3"; OUT="$4"
F=/root/destek-ortam/g1/eski/test/fixtures
: > "$OUT"
for DOSYA in kta2-g1/v249-g1-251.sqlite.gz d4a13-dka611/v249-251.sqlite.gz d4a13-dka611/v251.sqlite.gz kta2-g1/v249-kilitsiz-251.sqlite.gz; do
  echo "== $AD $Z $DOSYA" >> "$OUT"
  TMPDIR=/root/destek-ortam/g1/tmp TZ="$Z" ROOT="$ROOT" FILE="$F/$DOSYA" timeout -k 5 300 node --no-warnings /root/destek-ortam/g1/bin/g1-oku.mjs >> "$OUT" 2>&1 || echo "HATA $?" >> "$OUT"
done
