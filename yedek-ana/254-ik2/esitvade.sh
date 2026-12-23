#!/bin/bash
# [ETIKET=<ad>] esitvade.sh "<tohum:adet> …" "<kod:tür …>" — eşit vadesi sık rastgele seri; çıktı cikti/esit-<tohum>-<etiket>.json. DENEME = iki satırlık düzeltmenin atılacak kopyası
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul ONCELIK=${ONCELIK:-4} YER_BEKLE=7000 DENEME=${DENEME:-/root/destek-ortam/ana-yk/b1-dene}
for r in $1; do for x in $2; do K=${x%%:*}; T=${x##*:}; E=${ETIKET:-$K}; [ "$T" = ikiz ] && E=ikiz; mkdir -p "tmp/es-${r%%:*}-$E"
  TMPDIR="$PWD/tmp/es-${r%%:*}-$E" bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node esitvade.mjs "$K" "$T" "cikti/esit-${r%%:*}-$E.json" "$r" 2>&1 | tail -1 | cut -c1-400; done; done
