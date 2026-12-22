#!/bin/bash
# kos.sh <betik> [KOK] : ortamı kurar, kilitle koşar, çıktıyı <betik>.out'a yazar.
D=/root/destek-ortam/254-hazirlik/cz-mi13
export TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1
[ -n "${2:-}" ] && export KOK=$2
timeout 120 bash /root/destek-ortam/yuk-kilit.sh node "$D/$1" > "$D/${1%.mjs}${3:-}.out" 2>&1; kod=$?
echo "çıkış $kod" >> "$D/${1%.mjs}${3:-}.out"; cut -c1-260 "$D/${1%.mjs}${3:-}.out"
