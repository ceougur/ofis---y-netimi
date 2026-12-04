#!/bin/bash
# DAR KONTROL BKT-3 — yoklamaları tek kilit alımında sırayla koşar (her biri kendi süre sınırıyla). Çıktılar not defterinde.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/dk-bkt3
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-ab54f91c9920c2fb0
ESKI=/dev/shm/dk-bkt3-eski
export PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/dk-bkt3-tmp LANG=tr_TR.UTF-8
cd "$S" || exit 1
echo "başla $(date -u +%T) yük $(cat /proc/loadavg)" > "$S/kos-durum.txt"
for P in ${PROBLAR:-T N P R U D}; do
  for K in yeni eski; do
    D=$YENI; [ $K = eski ] && D=$ESKI
    DEPO=$D PROB=$P timeout -k 5 300 node prob-canli.mjs > "$S/$P-$K.txt" 2>&1
    echo "$P $K çıkış $? $(date -u +%T)" >> "$S/kos-durum.txt"
  done
done
for TZN in UTC Europe/Istanbul; do
  n=$(echo $TZN | tr / -)
  for NOW in "2026-11-01T10:00:00+03:00" "2027-01-01T09:30:00+03:00"; do
    m=$(echo $NOW | cut -c1-10)
    for K in yeni eski; do
      D=$YENI; [ $K = eski ] && D=$ESKI
      TZ=$TZN DEPO=$D NOW=$NOW timeout -k 5 300 node prob-api.mjs > "$S/api-$K-$n-$m.txt" 2>&1
      echo "api $K $n $m çıkış $? $(date -u +%T)" >> "$S/kos-durum.txt"
    done
  done
done
echo "bitti $(date -u +%T)" >> "$S/kos-durum.txt"
