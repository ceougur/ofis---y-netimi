#!/bin/bash
# 2.5.2 ana oturum — G1 ekran yürüyüşü: YENİ (s7-d) ve v2.5.1 kodunda, aynı G1 dosyasıyla, İstanbul saatinde (kullanıcının gerçek kurulumu — ders 14). Yük sarıcısıyla (ders 52).
# Betik KOŞMADAN ÖNCE ana yedek dalına gönderilir (KOPMA KURTARMA (3)).
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/s7d/ekran2/g1
FIX=/root/destek-ortam/ana-yk/s7c-ci/test/fixtures/kta2-g1/v249-g1-251.sqlite.gz
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
export HUKUK_LICENSE_URL=http://127.0.0.1:9
cd "$D" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLA yük $(cut -d' ' -f1-3 /proc/loadavg)" | tee -a ozet.txt
for k in yeni:/root/destek-ortam/ana-yk/s7c-ci v251:/root/destek-ortam/ana-yk/v251-s7b1b; do
  ad=${k%%:*}; kod=${k#*:}
  YUK_KILIT_BEKLE=3600 timeout 900 bash /root/destek-ortam/yuk-kilit.sh env TZ=Europe/Istanbul ROOT="$kod" FIX="$FIX" OUT="$D/$ad" node "$D/yuruyus-g1.mjs" > "$D/$ad.out" 2>&1
  rc=$?  # 17:11 ilk koşu: '$?' echo satırının $(date) alt kabuğundan sonra okunuyordu → hep 0 yazdı (ders 2); çıkış önce saklanır
  echo "$(date -u +%H:%M:%S) $ad çıkış $rc" | tee -a ozet.txt
done
echo "$(date -u +%H:%M:%S) BİTTİ" | tee -a ozet.txt
