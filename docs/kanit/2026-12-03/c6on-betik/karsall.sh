#!/bin/bash
# Kullanım: karsall.sh <kod kökü> <program.json klasörü> <çıktı klasörü> — var olan program çıktılarının hepsini yeniden karşılaştırır (program yeniden koşulmaz)
KOK="$1"; SRC="$2"; OUT="$3"
mkdir -p "$OUT" || exit 1
for P in "$SRC"/*.program.json; do
  AD=$(basename "$P" .program.json)
  bash /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/c6on/betik/kars1.sh "$KOK" "$P" "$OUT/$AD.fark.json" > "$OUT/$AD.kars.txt" 2>&1
  echo "$AD $?" >> "$OUT/ozet-cikis.txt"
done
