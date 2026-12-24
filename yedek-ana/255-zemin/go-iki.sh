#!/bin/bash
# go/kabul-ekran2 düzeltilmiş hücreyle: yeni kod (go-ekran) ve bugünkü kod (ace3aad17; --bugun: kırmızılar yalnız BUGUN_TUTMAZ)
cd /root/destek-ortam/255-dalga1 || exit 1
export YER_BEKLE=7000 ONCELIK=4 SURE=240
KOK=/root/destek-ortam/ana-yk/go-ekran-255 CIKTI=yeni-kabul-ekran2.txt bash kos.sh go kabul-ekran2.mjs > /dev/null 2>&1; echo "yeni çıkış $? · $(grep '^hücre' go/yeni-kabul-ekran2.txt | tail -1)"; grep -E "TUTMADI|HATA" go/yeni-kabul-ekran2.txt | cut -c1-240
KOK=/root/destek-ortam/ana-yk/rest-dene CIKTI=bugun-kabul-ekran2.txt bash kos.sh go kabul-ekran2.mjs --bugun > /dev/null 2>&1; echo "bugün çıkış $? · $(grep '^hücre' go/bugun-kabul-ekran2.txt | tail -1)"; grep "G22-1" go/bugun-kabul-ekran2.txt | cut -c1-240
