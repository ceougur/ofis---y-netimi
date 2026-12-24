#!/bin/bash
# mb-1 (muhasebe kâhini bakımı 23) — ana oturumun kendi koşusu: öz test iki saat diliminde (ders 16). Ağaç: ana-yk/mb-255 = ff0b53021
cd /root/destek-ortam/ana-yk/mb-255 || exit 1
export ONCELIK=6 YER_BEKLE=7000 HUKUK_LICENSE_URL=http://127.0.0.1:9
for t in UTC Europe/Istanbul; do
  b=$(date +%s); TZ=$t bash /root/destek-ortam/yuk-yer.sh timeout -k 5 1500 python3 test/bagimsiz/muhasebe/test_model.py > /root/destek-ortam/ana-yk/ek-tmp/mb-oz-${t//\//-}.txt 2>&1; k=$?
  echo "$t çıkış $k · $(( $(date +%s)-b )) sn · $(grep -E '^(Ran|OK|FAILED)' /root/destek-ortam/ana-yk/ek-tmp/mb-oz-${t//\//-}.txt | tr '\n' ' ')"
done
