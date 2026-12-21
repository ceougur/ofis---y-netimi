#!/bin/bash
# 2.5.3 G1c (ana oturum) — uçtan uca liste, G1c ağacında İstanbul: G1b'nin bekleyen B (23) + C (4) listeleri (G1c ⊃ G1b — iki kez koşulmasın) ∪ A'dan '+ Tahsilat' formunu açan /
# cümlesini denetleyen 6 senaryo (tyk-tur2a: DÜŞÜK-4 avans cümlesi) ∪ tarih-form-tarama-252. Senaryo başına 1200 sn.
Y=/root/destek-ortam/ana-yk/g1c
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1c/e2e-liste; Z=$O/ozet.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/g1c-e2e-tmp
mkdir -p $TMPDIR
kos() { local S=$1 f=$2 tz=$3 n=$4; mkdir -p /root/destek-ortam/ana-yk/g1c-e2e-ekran/$n
  (cd $S && DEPO=$S EKRAN_DIR=/root/destek-ortam/ana-yk/g1c-e2e-ekran/$n TZ=$tz bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > $O/e2e-$n.txt 2>&1); local r=$?
  echo "$(date -u +%H:%M:%S) e2e $n çıkış $r · $(tail -2 $O/e2e-$n.txt | tr '\n' ' ' | cut -c1-180)" >> $Z; }
echo "$(date -u +%H:%M:%S) başla · g1c $(git -C $Y rev-parse --short=9 HEAD) [$(git -C $Y status -s | tr '\n' ' ')]" > $Z
for f in $(cat $O/liste.txt); do
  [ -f "$Y/test/e2e/$f.mjs" ] || { echo "$(date -u +%H:%M:%S) e2e $f YOK" >> $Z; continue; }
  kos $Y $f Europe/Istanbul $f-IST
done
git -C $Y status -s > $O/sonra-status.txt
echo "$(date -u +%H:%M:%S) BİTTİ" >> $Z
cat $Z
