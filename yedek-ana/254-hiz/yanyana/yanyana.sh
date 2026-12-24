#!/bin/bash
# İki sürüm AYNI veride sırayla (ABBA ABBA): yanyana.sh <etiket> onizleme|acilis [devredilmiş veri klasörü]. Makine boşken; dört yer + ölçüm kilidi alınır.
B=/root/destek-ortam/254-hazirlik/hiz/yanyana; S=$B/$1; NE=$2; VERI=$3; mkdir -p "$S/tmp"; C=$S/$NE.txt
export TMPDIR=$S/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1 TZ=UTC
for i in 1 2 3 4; do eval "exec 2$i>/root/destek-ortam/yer-$i.lock"; flock -w 600 2$i || { echo "yer-$i alınamadı: ÖLÇÜLMEDİ"; exit 3; }; done
exec 28>/root/destek-ortam/olcum.lock; flock -x -w 600 28 || { echo "ölçüm kilidi alınamadı: ÖLÇÜLMEDİ"; exit 3; }
if [ "$NE" = onizleme ]; then mkdir -p "$S/veri" && { [ -s "$S/veri/destekofis.sqlite" ] || cp -a /root/destek-ortam/temiz-100k/data/destekofis.sqlite "$S/veri/"; } && sync; fi
for ad in ${SIRA:-eski yeni yeni eski eski yeni yeni eski}; do
  [ $ad = eski ] && R=/root/destek-ortam/ana-yk/son3 || R=/root/destek-ortam/ana-yk/aday2-254
  for n in $(seq 1 60); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 3; done
  if [ "$NE" = onizleme ]; then (cd "$R" && timeout -k 5 300 node "$B/tek-onizleme.mjs" "$R" "$S/veri/destekofis.sqlite"); else (cd "$R" && timeout -k 5 300 node "$B/tek-acilis.mjs" "$R" "$VERI"); fi | sed "s/^/$(date -u +%H:%M:%S) $ad /" | tee -a "$C" | cut -c1-420
done
