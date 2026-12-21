#!/bin/bash
# P1e birleşim adayı: komşular İstanbul (3 parça) → kâhin cari İST + defter iki TZ (cari UTC = yapım koşusu) → e2e İST (şema kapısı + taksit / iade / kilit / WhatsApp senaryoları)
. /root/destek-ortam/ana-yedek/yedek-ana/d3/p1e-kapi/ortak.sh
komsu; echo "$KOMSU" > $O/komsu-liste.txt; echo "$(date -u +%H:%M:%S) komşu dosya sayısı: $(echo "$KOMSU" | wc -l) · $(git -C $S rev-parse --short=9 HEAD)" >> $Z
P1=$(echo "$KOMSU" | awk 'NR%3==1'); P2=$(echo "$KOMSU" | awk 'NR%3==2'); P3=$(echo "$KOMSU" | awk 'NR%3==0')
tst komsu1 Europe/Istanbul $P1; tst komsu2 Europe/Istanbul $P2; tst komsu3 Europe/Istanbul $P3
(cd $S && TZ=Europe/Istanbul bash /root/destek-ortam/yuk-kilit.sh npm run -s test:kahin-cari > $O/kahin-cari-Europe-Istanbul.txt 2>&1); r=$?
echo "$(date -u +%H:%M:%S) kâhin cari Europe/Istanbul çıkış $r · $(grep -m1 'ÖZET' $O/kahin-cari-Europe-Istanbul.txt | cut -c1-200)" >> $Z
for tz in UTC Europe/Istanbul; do t=$(echo $tz|tr / -)
  (cd $S && TZ=$tz bash /root/destek-ortam/yuk-kilit.sh npm run -s test:kahin-defter > $O/kahin-defter-$t.txt 2>&1); r=$?
  echo "$(date -u +%H:%M:%S) kâhin defter $tz çıkış $r · $(grep -m1 'ÖZET' $O/kahin-defter-$t.txt | cut -c1-200)" >> $Z
done
for f in sema-kapisi-bs7 senaryo-iade-246 senaryo-kart-iade-gecmis-250 senaryo-kilit-iletileri-253 senaryo-ktaiade-iade-devir-252 senaryo-c7b-kabul-250 senaryo-c7b-tur3-250 senaryo-duzeltme-kilidi-250 senaryo-cari-243 senaryo-fatura-243 senaryo-pil-karti-245 senaryo-kart-faizi-250 senaryo-d5-devir-252 senaryo-p3a-devir-253 senaryo-whatsapp-gonder-248 senaryo-whatsapp-sablon-248; do
  mkdir -p /root/destek-ortam/ana-yk/p1e-kapi-ekran/$f
  (cd $S && DEPO=$S EKRAN_DIR=/root/destek-ortam/ana-yk/p1e-kapi-ekran/$f TZ=Europe/Istanbul timeout -k 5 1200 bash /root/destek-ortam/yuk-kilit.sh node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > $O/e2e-$f.txt 2>&1); r=$?
  echo "$(date -u +%H:%M:%S) e2e $f IST çıkış $r · $(tail -2 $O/e2e-$f.txt | tr '\n' ' ' | cut -c1-180)" >> $Z
done
echo "$(date -u +%H:%M:%S) KOS-B BİTTİ" >> $Z
