#!/bin/bash
# Küçük düzeltme turu 1 (UI11 + d5t2-yenile beklentisi): değişen e2e'ler (ders 28) + UI11 ekran senaryosu (komşu, ders 10). UTC.
cd /home/user/ofis---y-netimi || exit 1
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/kucuk1
for s in senaryo-p3a-devir-253 senaryo-d5t2-yenile-252 uiux-ui11-244; do
  timeout 1500 node tools/kanit.mjs kos k1-$s -- npm run test:$s > $O/$s.out 2>&1
  echo "$(date -u +%H:%M:%S) $s çıkış $? · $(grep -m1 '\[kanit\]' $O/$s.out | cut -c1-200)" >> $O/ozet.txt
done
