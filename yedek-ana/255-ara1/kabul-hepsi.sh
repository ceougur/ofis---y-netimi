#!/bin/bash
# Birleşik ağaçta bütün gizli kabul setleri, sırayla (tek yer). kabul-hepsi.sh <ağaç> <etiket>
K=$1; E=$2; D=/root/destek-ortam/255-dalga1; O=/root/destek-ortam/ana-yk/ek-tmp/kabul-$E.txt; : > $O; cd $D
for x in para/kabul-devir-supheli para/kabul-ikinci-yil para/kabul-ikinci-cek para/kabul-kart para/kabul-devir para/kabul-devir-eski para/kabul-devir-kayit para/kabul-listeler para/kabul-avans para/kabul-stok-fiyat para/kabul-kart-ekran kucuk/kabul-ekran kucuk/kabul-ekran2 kucuk/kabul-api kucuk/kabul-devir fatura/kabul-iptal fatura/kabul-kdv fatura/kabul-degersiz fatura/kabul-ekran go/kabul-para go/kabul-defter go/kabul-ekran go/kabul-ekran2 gunluk/kabul-gunluk gunluk/kabul-gunluk-ek gunluk/kabul-gunluk-ekran gunluk/kabul-gunluk-ekran2 tablo/kabul-gelir tablo/kabul-bilanco tablo/kabul-buyuk-defter tablo/kabul-toplam tablo/kabul-ekran onizle/kabul-onizle; do
  ad=${x%%/*}; b=${x##*/}; KOK=$K CIKTI=$b.$E.txt ONCELIK=5 YER_BEKLE=6900 SURE=290 bash kos.sh $ad $b.mjs > /dev/null 2>&1; k=$?
  echo "$(date -u +%H:%M) $x çıkış $k · $(tail -n 3 $ad/$b.$E.txt | grep -v '^çıkış' | tail -1 | cut -c1-160)" >> $O
done
