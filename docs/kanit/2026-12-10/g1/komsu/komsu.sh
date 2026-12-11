#!/bin/bash
# G1 komşu koşusu: komsu.sh <KOD> <TZ> <etiket> <liste dosyası> — listedeki test dosyaları tek tek (her biri kendi süre sınırıyla, yük kilidiyle). Çıktı /root/destek-ortam/g1/out/komsu/<etiket>.
KOD="$1"; Z="$2"; ETIKET="$3"; LISTE="$4"
OUT=/root/destek-ortam/g1/out/komsu/$ETIKET
mkdir -p "$OUT"
cd "$KOD" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/g1/tmp TZ="$Z"
for T in $(cat "$LISTE"); do
  n=$(basename "$T" .test.mjs)
  echo "== $n $(date -u +%H:%M:%S) yük $(cut -d' ' -f1 /proc/loadavg)" >> "$OUT/ozet.txt"
  timeout -k 5 1500 bash /root/destek-ortam/yuk-kilit.sh node --test "$T" > "$OUT/$n.out" 2>&1
  rc=$?
  echo "   çıkış $rc $(grep -E '^# (tests|pass|fail|cancelled|skipped|todo)' "$OUT/$n.out" | tr '\n' ' ')" >> "$OUT/ozet.txt"
done
echo "== bitti $(date -u +%H:%M:%S)" >> "$OUT/ozet.txt"
