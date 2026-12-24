#!/bin/bash
# para-1 düzeltme turunun komşuları (UTC): dört parça, ikişer ikişer
A=/root/destek-ortam/ana-yk/para1-255; cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
export TZ=UTC ES=2 ONCELIK=2 YER_BEKLE=7000
L() { (cd "$A" && ls $@ 2>/dev/null | grep '\.test\.mjs$' | sort -u); }
P1="$(L test/devir-goz-255* test/devir-gecmis-255* test/devir-yenile-*255* test/devir-eski-yol-mutant-255* test/kapali-kart-payi-255* test/kart-avans-sirasi-255* test/iki-kart-devir-254* test/devir-d4a7-bekleyen-sinifi* test/devir-d4a4-*)"
P2="$(L test/devir-d4c*)"
P3="$(L test/devir-p345* test/devir-kta* test/birlesik-d-ktaiade* test/d2-yenile* test/devir-d4b* test/devir-d5* test/devir-d2-*)"
P4="$(L 'test/*tahsilat*' 'test/*taksit*' 'test/*kart-*' 'test/ud4586*' 'test/*iptal*' 'test/s160*' 'test/*yaslandirma*' 'test/integrity*' 'test/mutabakat*' 'test/*acik-fatura*' test/yazim-duzeni* test/platform-tasinabilirlik* test/ci-kapi-listesi* test/kanit-araci* test/lisans-servisi-izolasyonu* test/bank-post-izinli* test/sema-kapisi-bs7*)"
echo "dosya: $(echo $P1 | wc -w) $(echo $P2 | wc -w) $(echo $P3 | wc -w) $(echo $P4 | wc -w)"
SURE=1800 bash kos.sh $A p1k1 $P1 & SURE=2400 bash kos.sh $A p1k2 $P2 & wait
SURE=2400 bash kos.sh $A p1k3 $P3 & SURE=2400 bash kos.sh $A p1k4 $P4 & wait; echo BİTTİ
