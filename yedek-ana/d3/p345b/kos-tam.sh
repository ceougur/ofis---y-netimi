#!/bin/bash
# Tam npm test (t253-p345b), iki yarım (ders 55: her yarım kendi süre sınırıyla). Kullanım: kos-tam.sh 1|2
Y=/root/destek-ortam/ana-yk/p345b; O=/root/destek-ortam/ana-yedek/yedek-ana/d3/p345b; S=$O/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TZ=UTC
cd $Y || exit 1
mapfile -t F < <(find test -name '*.test.mjs' -not -path '*/node_modules/*' | sort)
N=${#F[@]}; H=$(( (N+1)/2 ))
if [ "$1" = 1 ]; then P=("${F[@]:0:$H}"); else P=("${F[@]:$H}"); fi
echo "$(date -u +%H:%M:%S) tam-$1 başladı: ${#P[@]} / $N dosya" >> $S
node --disable-warning=ExperimentalWarning --test --test-concurrency=1 "${P[@]}" > $O/tam-$1.out 2>&1
echo "$(date -u +%H:%M:%S) tam-$1 UTC çıkış $? · $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $O/tam-$1.out | tr '\n' ' ')" >> $S
