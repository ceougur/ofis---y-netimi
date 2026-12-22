#!/bin/bash
# Yeniden deneme basan 53 senaryo (S-114) + TEMEL-02 / kalemsiz borçlu: son sürücü, yeni kod (birlesik5)
K=/root/destek-ortam/ana-yk/ek-tmp; cd /root/destek-ortam/ana-yk/wa-surucu-254 || exit 1; mkdir -p $K/t-yen
TMPDIR=$K/t-yen HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TZ=Europe/Istanbul YER_BEKLE=7000 ONCELIK=8 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 node test/bagimsiz/whatsapp-248/surucu.mjs --uc hizli --senaryo "$(cat $K/wa-yeniden.txt)" --cikti $K/wa-yeniden > $K/wa-yeniden-cikti.txt 2>&1; echo "çıkış $? · $(date -u +%H:%M)" >> $K/wa-yeniden-cikti.txt
grep -E '^# (tests|pass|fail|skipped)' $K/wa-yeniden-cikti.txt | tr '\n' ' '; python3 -I $K/wa-ozet.py wa-yeniden | cut -c1-300
