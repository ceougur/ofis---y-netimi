#!/bin/bash
# Eski kod (t254-birlesik4, OH'siz) + bitmiş sürücü: yalnız yeni kodda davranış farkı görülen senaryolar + paketin 21 senaryosu
K=/root/destek-ortam/ana-yk/ek-tmp; cd /root/destek-ortam/ana-yk/wa-eski-254 || exit 1; mkdir -p $K/t-eskifark
TMPDIR=$K/t-eskifark HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul ONCELIK=8 YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 3600 node test/bagimsiz/whatsapp-248/surucu.mjs --uc hizli --senaryo "$(cat $K/wa-liste.txt)" --cikti $K/wa-eski-fark > $K/wa-eski-fark.txt 2>&1; echo "çıkış $?" >> $K/wa-eski-fark.txt; grep -E "^# (tests|pass|fail|skipped)|^çıkış" $K/wa-eski-fark.txt | tr '\n' ' '
