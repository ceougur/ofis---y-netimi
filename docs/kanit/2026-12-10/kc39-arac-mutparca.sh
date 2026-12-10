#!/bin/bash
# KC-39 muhasebe mutasyon parçası: yük (1 dk) 4'ün altına inene kadar bekler (en çok 3600 sn), sonra kanıt aracıyla koşar.
# Kullanım: bash mutparca.sh <TZ> <kanıt adı> <aralık a:b>
tz=$1; ad=$2; ar=$3
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-ade9a34e0ca67bcc4
son=$(( $(date +%s) + 3600 ))
while :; do
  y=$(cut -d' ' -f1 /proc/loadavg)
  m=$(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo)
  if awk -v y="$y" 'BEGIN{exit !(y < 4)}' && [ "$m" -ge 2 ]; then break; fi
  [ "$(date +%s)" -ge "$son" ] && { echo "mutparca: 3600 sn içinde yük 4'ün altına inmedi (son yük $y, bellek $m GB)"; exit 76; }
  sleep 15
done
echo "mutparca: başlıyor $(date -u +%H:%M:%S) yük $y bellek ${m} GB"
cd "$W" || exit 1
TZ=$tz TMPDIR=/root/destek-ortam/kc39/tmp KANIT_DIR=/root/destek-ortam/kc39/kanit MUTASYON_ARALIK=$ar MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 \
  bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1800 node tools/kanit.mjs kos "$ad" -- python3 -I -B test/bagimsiz/muhasebe/mutasyon.py
rc=$?
echo "mutparca: bitti $(date -u +%H:%M:%S) rc=$rc"
exit $rc
