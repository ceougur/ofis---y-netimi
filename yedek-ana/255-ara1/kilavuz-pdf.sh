#!/bin/bash
# Kılavuz: PDF üret → programa kopyala → PDF denetimi → metin denetimi. bash kilavuz-pdf.sh <ağaç>
K=$1; cd "$K" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
node docs/kilavuz/pdf-uret.mjs docs/kilavuz DestekOfis-Kullanim-Kilavuzu || exit 1
cp docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf client/kilavuz/ || exit 1
node docs/kilavuz/pdf-denetle.mjs; p=$?
echo "PDF denetimi çıkış $p"
timeout -k 5 900 npm run -s test:kilavuz-metin | tail -25; m=${PIPESTATUS[0]}
echo "metin denetimi çıkış $m"
exit $((p + m))
