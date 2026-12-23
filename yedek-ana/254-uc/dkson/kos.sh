#!/bin/bash
# kos.sh <senaryo adı> <kod:dev ...>   (kendi kopyam; kök adları ortak.mjs'te)
export TMPDIR=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkson/tmp YER_BEKLE=3000 HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=Europe/Istanbul
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2/dkson; s=$1; shift; export SENARYO=$PWD/$s.json OKU=2027-01-15,2027-03-12,2027-05-12
for kd in "$@"; do ONCELIK=3 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 290 node --no-warnings yonlu.mjs ${kd%:*} ${kd#*:} 0 0 $PWD/cikti/$s-${kd%:*}${kd#*:}.json 2>&1 | tail -n 1 | cut -c1-300; done
