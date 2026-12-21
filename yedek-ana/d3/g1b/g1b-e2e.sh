#!/bin/bash
# 2.5.3 G1b (ana oturum) — uçtan uca. Kullanım: bash g1b-e2e.sh kart|A|B|C
#  kart: senaryo-g1-kart-253 yeni UTC + ESKİ (ana-yk/g1b-eski = G1 kodu + G1b senaryosu) İstanbul — eski kodda kırmızı beklenir, NEDENİ okunur (ders 7 / 38);
#        senaryo-kilit3-takvim-252 yeni UTC (İstanbul liste-A'da) — G1 madde 7'nin yeni cümlesine güncellenmiş beklenti (ders 28).
#  A / B: G1 adayının uçtan uca listeleri (değişen ekranların taraması ∪ kilit / iade / devir komşuları; 46 senaryo) — yeni İstanbul (ders 9 / 10 / 37).
#  C: G1b'nin değiştirdiği alanların komşu taramasından listelerde OLMAYAN dört senaryo (210, bkt1-cari-252, c7b-kabul-250, cari-243) — yeni İstanbul.
# Senaryo başına sınır 1200 sn; yarı başına 2 saatlik arka plan sınırının altında.
M=$1; case "$M" in kart|A|B|C) ;; *) echo "kart|A|B|C"; exit 2;; esac
Y=/root/destek-ortam/ana-yk/g1b; E=/root/destek-ortam/ana-yk/g1b-eski
O=/root/destek-ortam/ana-yedek/yedek-ana/d3/g1b/e2e; Z=$O/ozet-$M.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 TMPDIR=/root/destek-ortam/ana-yk/g1b-e2e-tmp
mkdir -p $TMPDIR
kos() { local S=$1 f=$2 tz=$3 n=$4; mkdir -p /root/destek-ortam/ana-yk/g1b-e2e-ekran/$n
  (cd $S && DEPO=$S EKRAN_DIR=/root/destek-ortam/ana-yk/g1b-e2e-ekran/$n TZ=$tz bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/e2e/$f.mjs > $O/e2e-$n.txt 2>&1); local r=$?
  echo "$(date -u +%H:%M:%S) e2e $n çıkış $r · $(tail -2 $O/e2e-$n.txt | tr '\n' ' ' | cut -c1-180)" >> $Z; }
echo "$(date -u +%H:%M:%S) başla $M · yeni $(git -C $Y rev-parse --short=9 HEAD) [$(git -C $Y status -s | tr '\n' ' ')] · eski $(git -C $E rev-parse --short=9 HEAD) [$(git -C $E status -s | tr '\n' ' ')]" > $Z
if [ "$M" = kart ]; then
  kos $Y senaryo-g1-kart-253 UTC g1-kart-yeni-UTC
  kos $E senaryo-g1-kart-253 Europe/Istanbul g1-kart-eski-IST
  kos $Y senaryo-kilit3-takvim-252 UTC kilit3-takvim-yeni-UTC
else
  for f in $(cat $O/liste-$M.txt); do
    [ -f "$Y/test/e2e/$f.mjs" ] || { echo "$(date -u +%H:%M:%S) e2e $f YOK" >> $Z; continue; }
    kos $Y $f Europe/Istanbul $f-IST
  done
fi
git -C $Y status -s > $O/sonra-status-yeni-$M.txt; git -C $E status -s > $O/sonra-status-eski-$M.txt
echo "$(date -u +%H:%M:%S) BİTTİ" >> $Z
cat $Z
