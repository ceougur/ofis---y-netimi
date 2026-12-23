#!/bin/bash
# 2.5.4 kılavuz: ekran görüntülerini AYRI klasöre üretir, depodakiyle karşılaştırır, metin denetimini koşar.  Kullanım: kilavuz.sh <ağaç> <etiket>
A=$1; E=$2; B=/root/destek-ortam/254-hazirlik/kilavuz/$E; OZ=$B/ozet.txt; mkdir -p "$B/ekran" "$B/tmp"; cd "$A" || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules TMPDIR=$B/tmp ONCELIK=${ONCELIK:-6} YER_BEKLE=7000
echo "$(date -u +%H:%M) BAŞLADI $(git rev-parse --short HEAD)" > "$OZ"
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node docs/kilavuz/ekran-cek.mjs "$B/ekran" > "$B/cek.txt" 2>&1; C=$?; echo "$(date -u +%H:%M) ekran-cek çıkış $C · $(tail -1 "$B/cek.txt" | cut -c1-200)" >> "$OZ"
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node docs/kilavuz/ekran-banka.mjs "$B/ekran" > "$B/banka.txt" 2>&1; C=$?; echo "$(date -u +%H:%M) ekran-banka çıkış $C · $(tail -1 "$B/banka.txt" | cut -c1-200)" >> "$OZ"
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node docs/kilavuz/ekran-banka.mjs --denetim > "$B/denetim.txt" 2>&1; C=$?; echo "$(date -u +%H:%M) metin denetimi çıkış $C · $(grep -E 'SONUÇ|# tests|# fail|denetim|bulunamad' "$B/denetim.txt" | tail -3 | tr '\n' ' ' | cut -c1-300)" >> "$OZ"
for f in docs/kilavuz/ekran/*.jpg; do n=$(basename "$f"); y="$B/ekran/$n"; [ -s "$y" ] || { echo "  YOK $n" >> "$OZ"; continue; }
  a=$(identify -format '%wx%h' "$f"); b=$(identify -format '%wx%h' "$y"); [ "$a" = "$b" ] || { echo "  BOY $n $a → $b" >> "$OZ"; continue; }
  d=$(compare -metric AE -fuzz 8% "$f" "$y" null: 2>&1 | awk '{print $1}'); echo "  $n fark $d piksel ($a)" >> "$OZ"; done
rm -rf "$B/tmp"; echo "$(date -u +%H:%M) BİTTİ" >> "$OZ"; cat "$OZ"
