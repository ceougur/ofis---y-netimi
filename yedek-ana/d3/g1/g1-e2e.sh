#!/bin/bash
# 2.5.3 G1 adayı (t253-g1-aday) — uçtan uca, İstanbul TZ (ders 9 / 10 / 28 / 37): değişen ekranların senaryoları test/e2e taramasıyla (Tahsil Edilen, İade ile Kapan,
# Nakit Akış, Vade Takip, Kapatan, kart dışı, Taksit Kartı, POS İade, Mevcut Borç; 36 dosya) ∪ kilit / iade / devir komşuları (10) = 46 senaryo, iki yarı (liste-A / liste-B).
# Kullanım: bash g1-e2e.sh A|B. Senaryo başına sınır 1200 sn; yarı başına 2 saatlik arka plan sınırının altında. senaryo-kilit3-takvim-252: bir beklentisi
# madde 7'nin yeni cümlesine göre eski (G1 raporu (e)) — kırmızının NEDENİ okunur (ders 38).
Y=$1; [ "$Y" = A ] || [ "$Y" = B ] || { echo "A ya da B"; exit 2; }
S=/root/destek-ortam/ana-yk/g1-yeni
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1/e2e; Z=$O/ozet-$Y.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/g1-e2e-tmp
mkdir -p $TMPDIR
echo "$(date -u +%H:%M:%S) başla $Y · $(git -C $S rev-parse --short=9 HEAD) · $(git -C $S status -s | tr '\n' ' ')" > $Z
for f in $(cat $O/liste-$Y.txt); do
  [ -f "$S/test/e2e/$f.mjs" ] || { echo "$(date -u +%H:%M:%S) e2e $f YOK" >> $Z; continue; }
  mkdir -p /root/destek-ortam/ana-yk/g1-e2e-ekran/$f
  (cd $S && DEPO=$S EKRAN_DIR=/root/destek-ortam/ana-yk/g1-e2e-ekran/$f TZ=Europe/Istanbul bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > $O/e2e-$f.txt 2>&1); r=$?
  echo "$(date -u +%H:%M:%S) e2e $f IST çıkış $r · $(tail -2 $O/e2e-$f.txt | tr '\n' ' ' | cut -c1-180)" >> $Z
done
git -C $S status -s > $O/sonra-status-$Y.txt
echo "$(date -u +%H:%M:%S) BİTTİ" >> $Z
cat $Z
