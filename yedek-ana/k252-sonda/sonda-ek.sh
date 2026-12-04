#!/bin/bash
# 2.5.2 ana oturum (04.12) — KİLİT SONDASI EK: aynı güne (31.12.2025) yeniden kilitlenince ekranın önerdiği İKİNCİ fiş yazılırsa
# Mutabakat Testi ve Kural Farkı ekranı ne der? ESKİ (v2.5.1 gerçek kodu) ve YENİ (çalışma dalı ucu 7e04a5256), iki TZ.
# Veri: sonda.sh'nin T7-<tz> tabanı (2.5.1 koduyla fiş + kilidi kaldır). Yük: küçük (tek node süreci); yük > 4 ise başlamaz.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-sonda
V251=/dev/shm/k252-sonda-v251; YENI=/dev/shm/k252-sonda-yeni
if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — başlamadı"; exit 3; fi
[ -e $V251/server/app.mjs ] && [ -e $YENI/server/app.mjs ] || { echo "kopya yok"; exit 5; }
echo "ESKİ $(git -C $V251 rev-parse --short HEAD) · YENİ $(git -C $YENI rev-parse --short HEAD) · yük $(cut -d' ' -f1-3 /proc/loadavg)"
cd $D || exit 1
for tz in UTC Europe/Istanbul; do
  t=$(echo $tz | tr '/' '-'); export TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/k252-sonda-tmp
  ROOT=$V251 BASE=T7-$t timeout -k 5 600 node sonda.mjs T7-eski-ikinci-$t kilit:2025-12-31 kf fis mut kf || exit 1
  ROOT=$YENI YENI=1 BASE=T7-$t timeout -k 5 600 node sonda.mjs T7-yeni-ikinci-$t kilit:2025-12-31 kf fis mut kf || exit 1
done
echo SONDA EK BITTI
