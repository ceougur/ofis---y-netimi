#!/bin/bash
# KTB hız ölçümü (ders 47, 52, 53 (a)): ÖZEL ölçüm kilidi altında; UTC eski → yeni, İstanbul yeni → eski. Her koşu öncesi /proc/loadavg.
O=/root/destek-ortam/ktb/hiz
mkdir -p $O /root/destek-ortam/ktb/tmp100k || exit 1
ESKI=/dev/shm/ktb-eski
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a0d63a48de412f5ec
kos() { # kos <etiket> <ağaç> <TZ>
  echo "{\"etiket\":\"$1\",\"tz\":\"$3\",\"adim\":\"once-loadavg\",\"loadavg\":\"$(cat /proc/loadavg)\",\"saat\":\"$(date -u +%H:%M:%S)\"}"
  ROOT=$2 VERI=/root/destek-ortam/temiz-100k/data PAROLA=Kapi-Olcum-2026! ETIKET=$1 TZ=$3 TMPDIR=/root/destek-ortam/ktb/tmp100k HUKUK_LICENSE_URL=http://127.0.0.1:9 \
    timeout -k 5 1700 node --disable-warning=ExperimentalWarning /root/destek-ortam/ktb/hiz.mjs 2>&1 | grep -E '^\{|rror'
}
t0=$(date +%s)
exec 8>>/root/destek-ortam/olcum.lock
flock -x -w 3600 8 || { echo "kilit alınamadı"; exit 75; }
echo "{\"adim\":\"kilit\",\"beklemeSn\":$(( $(date +%s) - t0 ))}"
kos eski $ESKI UTC
kos yeni $YENI UTC
kos yeni $YENI Europe/Istanbul
kos eski $ESKI Europe/Istanbul
echo '{"adim":"BITTI"}'
