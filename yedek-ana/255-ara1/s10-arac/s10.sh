#!/bin/bash
# Son incelemenin ortak aracı. Kullanım (hepsi kendi klasöründe: /root/destek-ortam/s10/<ad>/):
#   s10.sh <ad> sunucu <kod ağacı> <veri> <saat ISO>   programı açar (veri klasörü kalıcı; aynı veriyle yeni saatte açmak için önce 'dur')
#   s10.sh <ad> wa <kod ağacı> <saat ISO>              programı sahte WhatsApp servisiyle, bağlı açar (Ödeme Hatırlatma için; durdurmak: dur wa; giden iletiler wa-giden.json)
#   s10.sh <ad> dur <veri>                             yalnız kendi sunucunu durdurur
#   s10.sh <ad> tarayici                               kalıcı tarayıcı oturumunu açar (bir kez)
#   s10.sh <ad> js <<'EOF' … EOF                       tarayıcıda kod koşar (S, ac, require, b hazır; 'return' ettiğin yazılır)
#   s10.sh <ad> kapat                                  tarayıcı oturumunu kapatır
AD=$1; IS=$2; K=/root/destek-ortam/s10/$AD; A=/root/destek-ortam/s10/arac
case $AD in para1) P=47261;; para2) P=47262;; ekran1) P=47263;; ekran2) P=47264;; deneme) P=47265;; c-para1) P=47271;; c-para2) P=47272;; c-ekran1) P=47273;; c-ekran2) P=47274;; para1-255) P=47281;; para2-255) P=47282;; ekran1-255) P=47283;; ekran2-255) P=47284;; *) echo "ad: para1-255 para2-255 ekran1-255 ekran2-255"; exit 2;; esac
mkdir -p $K/tmp $K/resim; export TZ=Europe/Istanbul TMPDIR=$K/tmp PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 S10_PORT=$P
case $IS in
sunucu) L=$K/sunucu-$4.log; KOD=$3 nohup node /root/destek-ortam/ms-ux-son/arac/baslat.mjs --veri $K/$4 --port 0 --saat $5 > $L 2>&1 & echo $! > $K/sunucu-$4.pid
  for i in $(seq 1 80); do grep -q HAZIR $K/sunucu-$4.log 2>/dev/null && break; sleep 0.5; done; grep -o "HAZIR http[^ ]*" $K/sunucu-$4.log | cut -d' ' -f2 | tee $K/sunucu-$4.url;;
wa) KOD=$3 S10_KLASOR=$K nohup node /root/destek-ortam/s10/arac/wa-sunucu.mjs $4 > $K/sunucu-wa.log 2>&1 & echo $! > $K/sunucu-wa.pid
  for i in $(seq 1 80); do grep -q HAZIR $K/sunucu-wa.log 2>/dev/null && break; sleep 0.5; done; grep HAZIR $K/sunucu-wa.log; grep -o "HAZIR http[^ ]*" $K/sunucu-wa.log | cut -d' ' -f2 > $K/sunucu-wa.url;;
dur) kill $(cat $K/sunucu-$3.pid) && echo durdu;;
tarayici) nohup node $A/repl.mjs > $K/tarayici.log 2>&1 & echo $! > $K/tarayici.pid; for i in $(seq 1 60); do grep -q hazır $K/tarayici.log 2>/dev/null && break; sleep 0.5; done
  { echo "S.klasor='$K';"; cat $A/yard.js; } | curl -s --noproxy '*' --max-time 60 --data-binary @- http://127.0.0.1:$P/; echo;;
js) curl -s --noproxy '*' --max-time 280 --data-binary @- http://127.0.0.1:$P/; echo;;
kapat) kill $(cat $K/tarayici.pid) && echo kapandı;;
*) sed -n 2,8p $0;;
esac
