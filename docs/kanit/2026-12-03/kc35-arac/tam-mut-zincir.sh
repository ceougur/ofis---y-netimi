#!/bin/bash
# kc35: muhasebe tam mutasyonunun kalan parçaları — her parça kendi 1800 s sınırıyla, bitince kanıtı commit + yedek dalına gönderilir.
# Bir parça kırmızı / sınıra takılırsa zincir sürer (o parça BELİRSİZ / KIRMIZI yazılır; yalnız o parça yeniden koşulur).
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a8ddd36a58c42634b
cd "$W/test/bagimsiz/muhasebe" || exit 1
for p in "p3-utc UTC 206:309" "p4-utc UTC 309:412" "p1-ist Europe/Istanbul 0:103" "p2-ist Europe/Istanbul 103:206" "p3-ist Europe/Istanbul 206:309" "p4-ist Europe/Istanbul 309:412"; do
  set -- $p
  echo "== $1 $(date -u +%H:%M:%S) yük $(cut -d' ' -f1 /proc/loadavg)"
  TZ=$2 MUTASYON_ARALIK=$3 MUTASYON_HIZLI=1 MUTASYON_PARALEL=3 KANIT_DIR=$S/kc35-a/kanit \
    flock -s -w 3600 $S/olcum.lock timeout -k 5 1800 node ../../../tools/kanit.mjs kos kc35-muh-tam-mut-$1 -- python3 -I -B mutasyon.py \
    > $S/kc35-a/kanit/muh-tam-mut-$1.out 2>&1
  echo "$1 cikis $?"
  tail -5 $S/kc35-a/kanit/muh-tam-mut-$1.out | cut -c1-250
  case $1 in *utc) tz=UTC ;; *) tz=İstanbul ;; esac
  bash $S/kc35-a/arac/parca-kaydet.sh "$1" "kc35: muhasebe tam mutasyon parça ${1:1:1} ($tz, $3) kanıtı" 2>&1 | tail -3
  cd "$W/test/bagimsiz/muhasebe" || exit 1
done
echo "== bitti $(date -u +%H:%M:%S)"
