#!/bin/bash
# [VERI=bos] kos.sh <etiket> <yeni ağaç> <devir ağacı> [geri-al] : taze temiz-100k kopyasıyla tatbikat; çıktı /root/destek-ortam/ana-yk/ek-tmp/tatbikat/<etiket>.{txt,json}; veri kopyası TEMİZ bitince silinir
E=$1; Y=$2; D=$3; G=$4; S=/root/destek-ortam/ana-yk/ek-tmp/tatbikat; V=$S/veri-$E; B=/root/destek-ortam/ana-yedek/yedek-ana/255-ara1/tatbikat
mkdir -p "$S" && [ ! -e "$V" ] || { echo "veri klasörü var: $V"; exit 1; }
mkdir -p "$V/backups" "$V/tmp" || exit 1
if [ "${VERI:-}" = bos ]; then mkdir -p "$V/data"; else cp -a /root/destek-ortam/temiz-100k/data "$V/data" && rm -f "$V"/data/*.sqlite-shm || exit 1; fi
( cd "$Y" && HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul} TMPDIR=$V/tmp ONCELIK=${ONCELIK:-4} YER=5 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SN:-5400} node "$B/tatbikat-devir-255.mjs" "$Y" "$D" "$V" "$S/$E.json" $G > "$S/$E.txt" 2>&1 ); r=$?
echo "çıkış $r" >> "$S/$E.txt"; [ $r = 0 ] && rm -rf "$V"
echo "$(date -u +%T) $E çıkış $r · $(tail -2 "$S/$E.txt" | head -1 | cut -c1-200)"
