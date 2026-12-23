#!/bin/bash
# hizli.sh <ağaç> <etiket> <seri[:adet]…> — atılacak kopyada bir iki küçük seri; sonuç cikti/<seri>-<etiket>-li.json
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkuc/is || exit 1
export TZ=Europe/Istanbul HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 DENEME=$1; E=$2; shift 2
for x in "$@"; do s=${x%%:*}; a=0; [ "$x" != "$s" ] && a=${x##*:}; T=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/tmp/hz-$E-$s; mkdir -p "$T"
  O=""; [ "$a" = 0 ] && O=../cikti/$s.json
  TMPDIR=$T YER_BEKLE=1700 ONCELIK=2 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 420 node seri.mjs dene li "$s" "$a" "../cikti/$s-$E-li.json" $O > "$T/cikti.txt" 2>&1; C=$?; echo "$s $E çıkış $C $(tail -1 "$T/cikti.txt" | grep -o 'bitti.*ret [0-9]*')"; done
