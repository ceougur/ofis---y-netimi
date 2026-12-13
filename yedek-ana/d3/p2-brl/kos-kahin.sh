#!/bin/bash
# P2 birleşim adayı (t253-p2-brl): cari kâhini iki TZ (ders 60; mutabakat / güvenilirlik birim dosyaları tam npm test'te 7976/7976 koşuldu)
cd /root/destek-ortam/ana-yk/p2-brl || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
for tz in UTC Europe/Istanbul; do
  TZ=$tz bash /root/destek-ortam/yuk-kilit.sh npm run test:kahin-cari > /root/destek-ortam/ana-yedek/yedek-ana/d3/p2-brl/kahin-cari-${tz//\//-}.out 2>&1
  echo "$tz cikis=$?"
done
