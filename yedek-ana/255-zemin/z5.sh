#!/bin/bash
# Z5 (borç sırasının girdisinde Gider Ödemesi çifti kancası): davranış DEĞİŞMEZ → komşular aynen yeşil
Z=/root/destek-ortam/ana-yk/zemin-255; T=/root/destek-ortam/ana-yk/ek-tmp
export ONCELIK=4 YER_BEKLE=7000 SURE=1500
cd $Z || exit 1
bash $T/kos.sh $Z z5-komsu $(ls test/*.test.mjs | grep -E "obligation|kuyruk|tyk-|kilit2-s-|kilit-s-|kta2-d81|kta2-kc37|kf-guncel|birlesik-d-eiv|defter-kaynak-iz|iki-kart-devir-254|yaslandirma") 2>&1 | head -12
