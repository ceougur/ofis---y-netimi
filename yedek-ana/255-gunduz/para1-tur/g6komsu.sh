#!/bin/bash
# günlük işin ikinci düzeltme turunun komşuları (birlesim-255'in anlık kopyası değil, kendisi; koşarken ağaç değişmez)
A=/root/destek-ortam/ana-yk/birlesim-255; cd /root/destek-ortam/ana-yk/ek-tmp || exit 1
export TZ=UTC ES=2 ONCELIK=3 YER_BEKLE=7000
L() { (cd "$A" && ls $@ 2>/dev/null | grep '\.test\.mjs$' | sort -u); }
G1="$(L test/alis-fiyati-255* test/gunluk-255* test/d2-yenile-durak-254* test/devir-d4a6-* test/devir-d4c2-* test/devir-d4c3-g* test/duzenle-korunur-254* test/son-mm1-ileti* test/devir-d3-*stok* test/iki-kart-devir-254*)"
G2="$(L test/accounts-stock* 'test/*stok*' 'test/*taslak*' 'test/fatura-24*' test/invoices* 'test/*ciro*' 'test/*notlar*' 'test/case-notes*' 'test/kucuk-*255*' test/yazim-duzeni* test/platform-tasinabilirlik* test/ci-kapi-listesi* test/kanit-araci* test/lisans-servisi-izolasyonu* test/bank-post-izinli* test/sema-kapisi-bs7*)"
echo "dosya: $(echo $G1 | wc -w) $(echo $G2 | wc -w)"
SURE=2400 bash kos.sh $A g6k1 $G1 & SURE=2400 bash kos.sh $A g6k2 $G2 & wait; echo BİTTİ
