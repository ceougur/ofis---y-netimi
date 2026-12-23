#!/bin/bash
# kilit-kos.sh <KILITGUN> <etiket> <elle dosyası> — ikiz / son / mutant (deneme ağacı) / 2.5.3, elle kurulmuş müşteriler
cd /root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2 || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=${TZ:-Europe/Istanbul} YER_BEKLE=7000 ONCELIK=${ONCELIK:-4} KILITGUN=$1 DENEME=${DENEME:-/root/destek-ortam/ana-yk/ik3-dene}
E=$2; ELLE="$(cat "$3")"; export ELLE; N=$(python3 -I -c "import json,sys; print(len(json.load(open(sys.argv[1]))))" "$3")
for x in yeni:ikiz:ikiz yeni:devirli:son deneme:devirli:mut s253:devirli:s253; do
  IFS=: read -r kod tur ad <<< "$x"
  ( D=$PWD/tmp/$E-$ad; mkdir -p "$D"; TMPDIR=$D bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 node g.mjs "$kod" "$tur" "cikti/g$E-$ad.json" "70:$N" > "cikti/g$E-$ad.txt" 2>&1; C=$?; echo "$E $ad çıkış $C $(tail -1 "cikti/g$E-$ad.txt" | cut -c1-120)" ) &
done
wait
