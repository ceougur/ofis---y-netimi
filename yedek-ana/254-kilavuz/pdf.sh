#!/bin/bash
# Kılavuz PDF'i: üret + denetle + istemciye kopyala (aday-254). Kullanım: pdf.sh <etiket>
A=/root/destek-ortam/ana-yk/aday-254; O=/root/destek-ortam/254-hazirlik/kilavuz/$1; mkdir -p "$O/tmp"
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules TMPDIR="$O/tmp" YER_BEKLE=7000 ONCELIK=${ONCELIK:-3}
cd "$A" || exit 1
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node docs/kilavuz/pdf-uret.mjs docs/kilavuz DestekOfis-Kullanim-Kilavuzu > "$O/uret.txt" 2>&1; C=$?; echo "üret çıkış $C · $(tail -1 "$O/uret.txt" | cut -c1-200)"; [ $C = 0 ] || exit 1
cp docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf || exit 1
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node docs/kilavuz/pdf-denetle.mjs > "$O/denetle.txt" 2>&1; C=$?; echo "denetle çıkış $C · $(tail -4 "$O/denetle.txt" | tr '\n' ' ' | cut -c1-500)"
ls -la client/kilavuz/*.pdf | awk '{print $5}'; bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node --test test/kilavuz-surum.test.mjs test/kilavuz-pdf-surum.test.mjs test/kilavuz-metin-denetle.test.mjs test/updater.test.mjs > "$O/test.txt" 2>&1; C=$?; echo "testler çıkış $C · $(grep -E '^# (tests|pass|fail|cancelled|skipped)' "$O/test.txt" | tr '\n' ' ')"
