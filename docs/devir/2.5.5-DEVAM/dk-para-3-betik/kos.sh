#!/bin/bash
# kos.sh <çıktı adı> <süre sn> <betik> ; AGAC ortamdan. Aynı anda en çok 2 kendi koşum (iki kilit dosyası).
K=/root/destek-ortam/dk-para-3; export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=$K/tmp ONCELIK=4 YER_BEKLE=7000
while :; do for n in 1 2; do exec 7>"$K/yerim-$n.lock"; flock -n 7 && break 2; done; sleep 1; done
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$2" node "$K/betik/$3" > "$K/$1.log" 2>&1 7>&-; echo "cikis=$?" >> "$K/$1.log"; tail -1 "$K/$1.log"
