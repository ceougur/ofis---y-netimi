#!/bin/bash
# iki-kayit.sh <etiket> [ad=ağaç…] — aynı faturayı iki şüpheli kaydın tuttuğu küçük örnekler (iki-kayit.py → adımlar); devirsiz ikiz ↔ kod kopyaları. Yalnız ayrılan satırlar yazılır.
D=/root/destek-ortam/254-hazirlik/d1t2; A=/root/destek-ortam/ana-yk; E=$1; shift
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul}
[ $# = 0 ] && set -- yeni=$A/d1t2-254 d1once=/root/destek-ortam/dk-d1/eski
is=$(python3 -I $D/iki-kayit.py isler) || exit 1; N=$(python3 -I $D/iki-kayit.py say)
mkdir -p $D/cikti-t
bir() { export TMPDIR=$D/tmp/ik-$E-$1; mkdir -p $TMPDIR; KILITSIZ=$4 ISLER="$is" bash /root/destek-ortam/yuk-yer.sh timeout -k 5 300 node --no-warnings $D/kos.mjs $2 $3 1 $N $D/cikti-t/$E-$1.json 0 > $D/cikti-t/$E-$1.gunluk 2>&1; rmdir $TMPDIR 2>/dev/null; }
rm -f $D/cikti-t/$E-*.json
bir ikiz $A/d1t2-254 0 1 & for x in "$@"; do bir ${x%%=*} ${x#*=} 1 0 & done; wait
python3 -I $D/iki-kayit.py oku $D/cikti-t/$E ikiz $(for x in "$@"; do echo ${x%%=*}; done)
