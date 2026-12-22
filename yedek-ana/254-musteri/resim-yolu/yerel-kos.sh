#!/bin/bash
# Deneme sayfasını yerelde uçtan uca dener (ölçüm kilidi boşalınca). Kullanım: yerel-kos.sh <sayfa.html> <çıktı klasörü> [betik.mjs]
K=/root/destek-ortam/ana-yedek/yedek-ana/254-musteri/resim-yolu; mkdir -p "$2" || exit 1
exec 9>/root/destek-ortam/olcum.lock; flock -s -w 1500 9 || { echo "kilit alınamadı"; exit 3; }
export NODE_PATH=/home/user/ofis---y-netimi/node_modules PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 DISPLAY=${EKRAN:-:97}
Xvfb "$DISPLAY" -screen 0 1600x1200x24 >/dev/null 2>&1 & X=$!; sleep 1
timeout 240 node "$K/${3:-dene-sayfa.mjs}" "$1" "$2"; RC=$?
kill "$X"; wait "$X" 2>/dev/null; echo "çıkış $RC"; exit $RC
