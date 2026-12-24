#!/bin/bash
# muh-sec.sh <sürücü ağacı> <etiket> <tz> <parça sayısı> <senaryo önekleri virgülle> [program kökü]: seçilen muhasebe senaryoları parçalar hâlinde yan yana
A=$1; E=$2; Z=$3; N=$4; S=$5; P=$6; T=/root/destek-ortam/ana-yk/ek-tmp; cd "$A" || exit 1
ls test/bagimsiz/muhasebe/senaryolar/*.json | xargs -n1 basename | sed 's/\.json$//' | grep -E "^($(echo "$S" | tr ',' '|'))" > $T/muh-liste-$E.txt; echo "$(wc -l < $T/muh-liste-$E.txt) senaryo"
for i in $(seq 0 $((N-1))); do ( mkdir -p $T/tmp-mp-$E-$i; L=$(awk -v n=$N -v i=$i 'NR%n==i' $T/muh-liste-$E.txt | paste -sd,); [ -z "$L" ] && exit
  rm -rf $T/muh-$E-$i; HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$T/tmp-mp-$E-$i ONCELIK=${ONCELIK:-3} YER=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$L" --tz "$Z" ${P:+--program "$P"} --cikti $T/muh-$E-$i --veri $T/tmp-mp-$E-$i/veri --paralel 1 > $T/muh-$E-$i.txt 2>&1
  echo "$(date -u +%H:%M:%S) $E parça $i çıkış $? · $(grep -E '^# (tests|pass|fail)' $T/muh-$E-$i.txt | tr '\n' ' ')"; rm -rf $T/tmp-mp-$E-$i ) & done; wait
