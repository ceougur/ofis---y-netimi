#!/bin/bash
# KTA-2 (c): ROOT kodunda dört G1 sınıfı dosyasını TZ'de okur. Kullanım: g1-dort.sh <ROOT> <TZ> <çıktı dosyası>
ROOT="$1"; Z="$2"; OUT="$3"
G=/root/destek-ortam/kta2/g1
: > "$OUT"
for F in v249-g1-251.sqlite v249-251.sqlite v251.sqlite v249-kilitsiz-251.sqlite; do
  echo "== $F" >> "$OUT"
  TMPDIR=/dev/shm/kta2-tmp TZ="$Z" ROOT="$ROOT" FILE="$G/$F" timeout -k 5 300 node /root/destek-ortam/kta2/bin/g1-oku.mjs >> "$OUT" 2>&1 || echo "HATA $?" >> "$OUT"
done
