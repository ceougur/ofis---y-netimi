#!/bin/bash
# dk-s7 (a) koşucu: yük ≤ 4 olana kadar bekler (en çok 40 dk), sonra iki kod × iki saat dilimi, yük kilidiyle.
# Kullanım: bash a-kos.sh <betik.mjs> <çıktı-öneki>
B=$1; O=$2
YENI=${YENI:-/home/user/ofis---y-netimi/.claude/worktrees/agent-a1a9c2810013d71d2}
ESKI=${ESKI:-/root/destek-ortam/dk-s7/eski}
export TMPDIR=/root/destek-ortam/dk-s7/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
son=$(( $(date +%s) + 2400 ))
while :; do
  y=$(cut -d' ' -f1 /proc/loadavg)
  awk -v y="$y" 'BEGIN{exit !(y < 4)}' && break
  [ "$(date +%s)" -ge "$son" ] && { echo "yük 40 dk düşmedi ($y) — koşulmadı"; exit 76; }
  sleep 10
done
echo "başla $(date -u +%H:%M:%S) yük $(cat /proc/loadavg)"
for kod in yeni eski; do
  R=$YENI; [ $kod = eski ] && R=$ESKI
  for tz in UTC Europe/Istanbul; do
    t=${tz##*/}
    ROOT=$R OUT=$O-$kod-$t.json TZ=$tz bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 600 node --disable-warning=ExperimentalWarning "$B"
    echo "$kod $t çıkış $?"
  done
done
echo "bitti $(date -u +%H:%M:%S)"
