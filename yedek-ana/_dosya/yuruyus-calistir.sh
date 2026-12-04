#!/bin/bash
# D4a2345 ekran yürüyüşü: devirli verinin TAZE kopyası (bellekte), sonra kodu (f4cc65fa4), sahte saat 10.01.2027; iki TZ'den İstanbul (ekran kullanıcının TZ'si).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
export OLCUM_PAROLA=$(python3 -I -c "import re,sys;print(re.search(r'const PASS = \"([^\"]+)\"', open(sys.argv[1]).read()).group(1))" $SP/ana-kabul/betik/olc-kart.mjs) || exit 1
K=/dev/shm/d4a2345-yur
rm -rf "$K/veri" || exit 1
mkdir -p "$K" || exit 1
cp -a $SP/k252-d4a2345/veri/devirli-100k/. "$K/veri" 2>/dev/null || cp -a /dev/shm/k252-d4a2345-veri/devirli-100k "$K/veri" || exit 1
ls "$K/veri/data/destekofis.sqlite" || exit 1
cd /dev/shm/sa-d4a2345 || exit 1
export PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9
timeout 1500 node $SP/k252-d4a2345/betik/yuruyus-d4a2345.mjs /dev/shm/sa-d4a2345 "$K/veri" $SP/k252-d4a2345/yuruyus
echo "çıkış $?"
