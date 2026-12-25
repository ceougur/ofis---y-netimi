#!/bin/bash
# model-kapisi.sh <ağaç> <etiket> : GitHub kapısının programa bakan öbür model adımları (cari ve muhasebe sürücüsü ayrıca koştu), aynı komutlar, sırayla
A=$1; E=$2; D=/root/destek-ortam/ana-yk/ek-tmp/model-$E; mkdir -p $D/tmp; OZ=$D/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_NO_WARNINGS=1 TZ=UTC TMPDIR=$D/tmp
k() { local ad=$1 sn=$2; shift 2; ( cd "$A" && ONCELIK=${ONCELIK:-5} YER=4 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 "$sn" "$@" ) > $D/$ad.out 2>&1; local r=$?; echo "$(date -u +%H:%M:%S) $ad çıkış $r · $(grep -hE 'denetim geçti|^# (tests|pass|fail)|geçti|OK$|^Ran ' $D/$ad.out | tail -3 | tr '\n' ' ' | cut -c1-220)" >> $OZ; }
k defter 1800 npm run -s test:kahin-defter
k tutar 1800 npm run -s test:kahin-tutar
k muhasebe-model 1800 python3 -I test/bagimsiz/muhasebe/test_model.py
k ebelge-model 1800 python3 test/bagimsiz/ebelge/test_model.py
k ebelge-senaryo 3600 npm run -s test:kahin-ebelge -- --senaryo test/bagimsiz/ebelge/senaryolar --ux15 acik
k maliyet 3600 npm run -s test:kahin-maliyet
k mobil-yazma 3600 npm run -s test:kahin-mobil-yazma -- --haric E02-es-havale-pos-mobil,E02-es-havale-pos-masaustu
echo "$(date -u +%H:%M:%S) BİTTİ" >> $OZ; cat $OZ
