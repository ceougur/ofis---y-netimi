#!/bin/bash
# Ana oturumun gizli kabulleri: go-ekran, gunluk, kucuk-e (ajanların 'ANA YANIT HAZIR' commit'lerine karşı). Sıra tek tek; çıktı <paket>/yeni-<betik>.txt
cd /root/destek-ortam/255-dalga1 || exit 1
export YER_BEKLE=7000 ONCELIK=${ONCELIK:-4} SURE=${SURE:-240}
A=/root/destek-ortam/ana-yk
k() { KOK=$A/$2 CIKTI=yeni-${3%.mjs}.txt bash kos.sh $1 $3 > /dev/null 2>&1; c=$?; echo "$1 $3 çıkış $c · $(grep '^hücre' $1/yeni-${3%.mjs}.txt | tail -1)"; grep -E "TUTMADI|HATA" $1/yeni-${3%.mjs}.txt | cut -c1-260 | head -12; }
for p in "$@"; do
  case $p in
    go) k go go-ekran-255 kabul-ekran2.mjs;; # kabul-ekran.mjs sunucu paketini de ister: go-sunucu birleşince
    gunluk) for b in kabul-gunluk kabul-gunluk-ek kabul-gunluk-ekran kabul-gunluk-ekran2; do k gunluk gunluk-255 $b.mjs; done;;
    kucuk) for b in kabul-api kabul-devir kabul-ekran kabul-ekran2; do k kucuk kucuk-e-255 $b.mjs; done;;
  esac
done
