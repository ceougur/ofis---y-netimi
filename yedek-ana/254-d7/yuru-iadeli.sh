#!/bin/bash
# Kullanım: yuru-iadeli.sh <ağaç> <etiket>   → resimler ve metin: 254-hazirlik/d1t2/yuru/<etiket>/
A="$1"; O=/root/destek-ortam/254-hazirlik/d1t2/yuru/$2; mkdir -p "$O/tmp"
export DEPO="$A" EKRAN_DIR="$O" TMPDIR="$O/tmp" HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules YER_BEKLE=${YER_BEKLE:-7000} ONCELIK=${ONCELIK:-3}
cd "$A" && bash /root/destek-ortam/yuk-yer.sh timeout -k 5 420 node /root/destek-ortam/ana-yedek/yedek-ana/254-d7/yuru-iadeli.mjs > "$O/cikti.txt" 2>&1; echo "$2 çıkış $? · $(tail -1 "$O/cikti.txt" | cut -c1-200)"; rmdir "$O/tmp" 2>/dev/null
