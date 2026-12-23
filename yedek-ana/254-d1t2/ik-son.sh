#!/bin/bash
# ik-son.sh <ağaç> <etiket> — iki kart kuralının son hâli: 5 rastgele dizi (590 müşteri) + okuma; ardından IK gizli kabulü. Özet: gece/<etiket>.txt
A=$1; E=$2; D=/root/destek-ortam/254-hazirlik/d1t2; K=/root/destek-ortam/254-hazirlik/dalga2/ikikart; O=$D/gece/$E.txt; : > "$O"
yaz() { echo "$(date -u +%H:%M) $*" | tee -a "$O"; }
( cd $K/dk && bash seri-yeni.sh "$A" "$E" :11:130:0 :12:130:1 temiz:31:110:1 degis:41:110:0 sup:21:110:0 > cikti/seri-$E.txt 2>&1
  python3 -I sinif.py "$E" 11 12 temiz31 degis41 sup21 > cikti/sinif-$E.txt 2>&1; python3 -I ger.py "$E" 11 12 temiz31 degis41 sup21 > cikti/ger-$E.txt 2>&1
  yaz "SERİ $(grep '^##' cikti/sinif-$E.txt | sed 's/devirsizden ayrılan müşteri (kalan, taksit, gecikmiş): //' | tr '\n' ' ')"; yaz "GERİLEME $(grep -h -o 'MÜŞTERİ GERİLEMESİ[^;]*; alan gerilemeli müşteri [0-9]*' cikti/seri-$E.txt | tr '\n' ' ')" ) &
( ONCELIK=4 YER_BEKLE=3600 bash $K/kabul-kos.sh "$A" "$E" > /dev/null 2>&1; yaz "IK KABUL $(cut -c1-120 $K/ozet-$E.txt | tr '\n' ' ')" ) &
wait; yaz BİTTİ
