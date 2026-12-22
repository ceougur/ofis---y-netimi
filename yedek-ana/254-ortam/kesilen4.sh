#!/bin/bash
# Ajanlardan kesilip koşulmayan dört ekran denemesi (D BM-254-KALITE), birleşik ağaçta, TEK TEK, ortak sırada.
A=/root/destek-ortam/ana-yk/birlesik-254; T=/root/destek-ortam/ana-yk/dalga1b-tmp
for s in senaryo-donem-kilidi-ilerleme-250 senaryo-225 senaryo-211 ui-ux-217; do
  while [ "$(awk '{print ($1>4.0)}' /proc/loadavg)" = 1 ]; do sleep 5; done
  YER_BEKLE=3600 SURE=900 bash /root/destek-ortam/ana-yk/e2e-254.sh "$A" "$s" "b5-$s" | tail -2
done
