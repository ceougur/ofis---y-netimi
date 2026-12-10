#!/bin/bash
# dk-son (j): birleşik turun 5 yeni + 3 değişen testi ESKİ kodda (t252-s7-d) — beklenen kırmızı mı. Çalışma klasörü: $1 (eski kopya), çıktı: $2.
K="$1"; O="$2"
mkdir -p "$O" || exit 1
for f in birlesik-d-eiv-pos-bag-252 birlesik-d-kdv-olgu-252 birlesik-d-ktaiade-252 birlesik-d-ktb-supheli-252 birlesik-d-pos-iptal-252 devir-ktaiade-c-iade-kalemi devir-ktb-tur11-kabul kta2-d81-iade-bag-252; do
  (cd "$K" && TZ=Europe/Istanbul TMPDIR=/root/destek-ortam/dk-son/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1500 node --test --test-reporter=tap "test/$f.test.mjs" > "$O/$f.tap" 2>&1)
  echo "$f exit $?" >> "$O/ozet.txt"
done
echo BITTI >> "$O/ozet.txt"
