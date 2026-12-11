#!/bin/bash
# 2.5.2 ana oturum — D4a2345 HA ek ölçümü: Kasa Giriş + nakit tahsilat 15'er kez, ABBA (önce/sonra/sonra/önce), her koşu taze 100 bin kopyada, özel kilit görünür beklenir.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
O=$SP/k252-d4a2345/hiz; K=$SP/ana-kabul/kopya
export HUKUK_LICENSE_URL=http://127.0.0.1:9
exec 9>"$SP/olcum.lock"
echo "$(date -u +%H:%M:%S) HAK: özel kilit bekleniyor · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ADIMLAR.txt
flock -x -w 2400 9 || { echo "$(date -u +%H:%M:%S) HAK: kilit alınamadı — BAŞLAMADI" >> $O/ADIMLAR.txt; exit 7; }
sleep 90; awk '{exit !($1 <= 2.0)}' /proc/loadavg || sleep 120
awk '{exit !($1 <= 2.0)}' /proc/loadavg || { echo "$(date -u +%H:%M:%S) HAK: yük > 2 — ÖLÇÜLMEDİ" >> $O/ADIMLAR.txt; exit 8; }
n=0; for yan in once sonra sonra once; do n=$((n+1))
  [ $yan = once ] && R=/dev/shm/d4a2345-once || R=/dev/shm/sa-d4a2345
  rm -rf $K && cp -a $SP/ana-kabul/temiz-100k $K || exit 1; sync
  echo "$(date -u +%H:%M:%S) HAK $n $yan ($(git -C $R rev-parse --short HEAD)) · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ADIMLAR.txt
  (cd $SP/k252-d4a2345/betik && timeout 900 node --disable-warning=ExperimentalWarning olc-kasa.mjs $R $K 15 > $O/HAK-$n-$yan.txt 2>&1; echo "çıkış $? · sonda $(cat /proc/loadavg)" >> $O/HAK-$n-$yan.txt)
done
rm -rf $K
echo "$(date -u +%H:%M:%S) HAK bitti · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $O/ADIMLAR.txt
