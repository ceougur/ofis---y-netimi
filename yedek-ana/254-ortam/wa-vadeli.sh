#!/bin/bash
# Şüpheli / vadeli 60 senaryo, yeni sürücü: yeni kod (birlesik5) → eski kod (OH'siz, birlesik4)
K=/root/destek-ortam/ana-yk/ek-tmp
for a in surucu eski; do cd /root/destek-ortam/ana-yk/wa-$a-254 || exit 1; mkdir -p $K/t-vad-$a
TMPDIR=$K/t-vad-$a HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul YER_BEKLE=7000 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 node test/bagimsiz/whatsapp-248/surucu.mjs --uc hizli --senaryo "$(cat $K/wa-vadeli.txt)" --cikti $K/wa-vadeli-$a > $K/wa-vadeli-$a.txt 2>&1; echo "çıkış $? · $(date -u +%H:%M)" >> $K/wa-vadeli-$a.txt; echo "$a: $(grep -E '^# (tests|pass|fail|skipped)|^çıkış' $K/wa-vadeli-$a.txt | tr '\n' ' ')"; done
