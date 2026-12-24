#!/bin/bash
# muh-parca.sh <sürücü ağacı> <etiket> <tz> <parça sayısı> [program kökü] : bütün muhasebe senaryoları parçalar hâlinde, ortak sırada; çıktı ek-tmp/muh-<etiket>-<i>/ ve .txt; program kökü verilirse o sürüm sınanır
A=$1; E=$2; Z=$3; N=$4; P=$5; T=/root/destek-ortam/ana-yk/ek-tmp; cd "$A" || exit 1
ls test/bagimsiz/muhasebe/senaryolar/*.json | xargs -n1 basename | sed 's/\.json$//' > $T/muh-liste-$E.txt
for i in $(seq 0 $((N-1))); do ( mkdir -p $T/tmp-mp-$E-$i; L=$(awk -v n=$N -v i=$i 'NR%n==i' $T/muh-liste-$E.txt | paste -sd,)
  HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=$T/tmp-mp-$E-$i ONCELIK=${ONCELIK:-5} YER=${YER:-4} YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 3000 node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo "$L" --tz "$Z" ${P:+--program "$P"} --cikti $T/muh-$E-$i --veri $T/tmp-mp-$E-$i/veri --paralel 1 > $T/muh-$E-$i.txt 2>&1
  echo "$(date -u +%H:%M:%S) $E parça $i çıkış $? · $(grep -E '^# (tests|pass|fail|cancelled)' $T/muh-$E-$i.txt | tr '\n' ' ')"; rm -rf $T/tmp-mp-$E-$i ) & done
wait
