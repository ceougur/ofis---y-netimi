#!/bin/bash
# Ana oturum: dk-s7 B1 yeniden üretimi (ders 16) — s7-d (c319431b4) üzerinde, ajanın betiğiyle (yedek dalı ab9ead2e8).
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/s7d/dk-s7-b1
mkdir -p /root/destek-ortam/ana-b1-tmp || exit 1
for tz in UTC Europe/Istanbul; do
  ad=$(echo $tz | tr '/' '-')
  ROOT=/root/destek-ortam/ana-yk/s7c-ci TMPDIR=/root/destek-ortam/ana-b1-tmp TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 \
    timeout -k 5 600 bash /root/destek-ortam/yuk-kilit.sh node $D/e-cari-silme.mjs > $D/yeni-$ad.json 2> $D/yeni-$ad.err
  echo "$tz çıkış $?" >> $D/ozet.txt
done
rm -rf /root/destek-ortam/ana-b1-tmp
