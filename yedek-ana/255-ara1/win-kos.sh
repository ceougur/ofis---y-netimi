#!/bin/bash
# win-kos.sh <ağaç> <etiket> <test…>: seçilen testleri açık tutamak benzetimiyle, dosya başına ayrı koşu, ortak sırada yan yana
A=$1; E=$2; shift 2; T=/root/destek-ortam/ana-yk/ek-tmp; rm -f $T/tutamak-$E.txt; cd "$A" || exit 1
for f in "$@"; do b=$(basename $f .test.mjs); ( TUTAMAK_DOSYA=$T/tutamak-$E.txt HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 YER=4 ONCELIK=${ONCELIK:-5} YER_BEKLE=6000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 600 node --import $T/win-tutamak.mjs --test --test-reporter=tap test/$b.test.mjs > $T/win-$E-$b.txt 2>&1; echo "$b çıkış $? · $(grep -E '^# (pass|fail)' $T/win-$E-$b.txt | tr '\n' ' ')" ) & done; wait
echo "--- açık tutamakla taşınan / silinen:"; sort $T/tutamak-$E.txt 2>/dev/null | uniq -c | sort -rn | head -40 | cut -c1-330
