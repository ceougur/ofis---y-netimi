#!/bin/bash
# Ana oturum — DK-D4a2345 B3 / B4 / B7 yeniden denemesi, D4a TUR 9 kodu (e8d6fbd84), iki TZ. Her koşu kendi süre sınırıyla.
Y=/dev/shm/k252-b347; O=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-b347
export TMPDIR=/dev/shm/k252-b347-tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
cd $O || exit 1
echo "başla $(date -u +%H:%M:%S) yük $(cat /proc/loadavg)"
for k in "e2 UTC e2-devirli.mjs /tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/dk-d4a2345" "e2b UTC e2b-devirli.mjs $O" "e2b Europe/Istanbul e2b-devirli.mjs $O" "e9b UTC e9b-yaslandirma.mjs $O" "e9b Europe/Istanbul e9b-yaslandirma.mjs $O"; do
  set -- $k; ad=$1; tz=$2; betik=$4/$3; et=$(echo $tz | tr '/' '-')
  echo "== $ad $tz $(date -u +%H:%M:%S) yük $(cut -d' ' -f1 /proc/loadavg)"
  TZ=$tz timeout -k 5 600 node $betik $Y $O/cikti-$ad-$et > $O/$ad-$et.txt 2>&1; echo "çıkış $? ($ad $tz) $(date -u +%H:%M:%S)"
done
echo "bitti $(date -u +%H:%M:%S)"
