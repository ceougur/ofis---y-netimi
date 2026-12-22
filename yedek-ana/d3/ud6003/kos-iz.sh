#!/bin/bash
# kos-iz.sh <iz ağacı> <çıktı klasörü> <tohum> — 5.000 işlemlik aynı takvimle (ders: BM-UD4932-MUT9-YU — toplam değişirse sıra değişir), ilk 'yanlış ret'te durur, durum + veri dosyası saklanır
A=$1; O=$2; t=$3; mkdir -p "$O/tmp"; rm -rf "$O/t$t.jsonl" "$O/vt$t"
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR="$O/tmp" TZ=UTC UD_IZ="$O/t$t.jsonl" UD_DUR=1 UD_VT="$O/vt$t"
cd "$A" && bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 5400 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --islem 5000 --tohum $t --tohumlar 1 > "$O/t$t.out" 2>&1
echo "çıkış $? $(date -u +%H:%M:%S)"; tail -5 "$O/t$t.out" | cut -c1-600
