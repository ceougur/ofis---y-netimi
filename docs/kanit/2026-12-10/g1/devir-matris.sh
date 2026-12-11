#!/bin/bash
# devir-matris.sh <ad> <ROOT> <çıktı klasörü> [dosya] — iki TZ × iki seçenek
AD="$1"; ROOT="$2"; O="$3"; F="${4:-kta2-g1/v249-g1-251.sqlite.gz}"; S=$(basename "$F" .sqlite.gz)
for Z in UTC Europe/Istanbul; do for OPT in borc-alacak sadece-bakiye; do
  OUT="$O/devir-$AD-$S-${Z//\//-}-$OPT.txt"
  TMPDIR=/root/destek-ortam/g1/tmp TZ="$Z" ROOT="$ROOT" FILE="/root/destek-ortam/g1/eski/test/fixtures/$F" OPT=$OPT timeout -k 5 600 node --no-warnings /root/destek-ortam/g1/bin/g1-devir.mjs > "$OUT" 2>&1 || echo "HATA $?" >> "$OUT"
done; done
