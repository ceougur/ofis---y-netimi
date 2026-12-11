#!/bin/bash
# olc-k8 duman koşusu — YENİ (aday3 = f7beac70c), N=3; özel ölçüm kilidi
K=/root/destek-ortam/ana-yk/k8-duman
R=/root/destek-ortam/ana-yk/aday3
rm -rf "$K/veri" && mkdir -p "$K/veri/backups" "$K/tmp" && cp -a /root/destek-ortam/temiz-100k/data "$K/veri/data" && sync || exit 1
cd "$R" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC
flock -x -w 1800 /root/destek-ortam/olcum.lock timeout -k 5 1200 node --disable-warning=ExperimentalWarning /root/destek-ortam/ana-yedek/yedek-ana/d2/aday3/olc-k8.mjs "$R" "$K/veri" "$K/tmp/duman-yeni.json" 3
echo "cikis $?"
