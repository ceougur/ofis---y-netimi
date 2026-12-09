#!/bin/bash
# DALGA 2 — iki yolun YENİDEN ÖLÇÜMÜ, SOĞUMALI (hiz3; ana oturum, 09.12.2026 — hiz2'de 2–4. koşular önceki koşunun KENDİ yükünü taşıyordu: ölçülen ön izleme %138 işlemci, dış süreç yok;
# bu sürüm her koşudan ÖNCE 1 dk yükü ≤ 1,0 olana dek bekler (en çok 10 dk), geçerlik = koşu başındaki yük ≤ 2 + koşu sonunda dış süreçlerin işlemci dökümü; ders 15 / 47 / 52 / 53 (a); ders 15 / 47 / 52 / 53 (a)). TABAN = çalışma dalı kodu d4f72d344 (/dev/shm/d2-taban),
# YENİ = DALGA 2 birleşim adayı t252-d2b (/dev/shm/d2b; kod = sınama 09aa28eca + çalışma dalının CI / paket ayarları). Veri /root/destek-ortam/temiz-100k,
# her koşu TAZE kopya, sıra ABBA, TZ=UTC; özel kilit; yük > 2 olan koşu GEÇERSİZ. N örnek (varsayılan 11).
# Çalıştır: bash dalga2-hiz3.sh [N]
N=${1:-11}; D=/tmp/claude-0/s/464153500745/scratchpad/d2/hiz3; P=/dev/shm/ana-yedek/yedek-ana/d2/olc-iki.mjs
T=/dev/shm/d2-taban; Y=/dev/shm/d2b; V=/dev/shm/d2-hiz3-veri; OUT=$D/hiz3.txt
mkdir -p $D /dev/shm/d2-hiz3-tmp || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=/dev/shm/d2-hiz3-tmp
OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1; export OLCUM_PAROLA
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)$(awk '{if ($1 > 2.0) print " · GEÇERSİZ (yük > 2)"}' /proc/loadavg)"; }
echo "HIZ3 DALGA 2 (soğumalı) · N $N · $(date -u +%H:%M:%S) · taban $(git -C $T rev-parse --short HEAD) · yeni $(git -C $Y rev-parse --short HEAD) · bellek boş $(free -g | awk 'NR==2{print $7}') GB" > $OUT
exec 9>/root/destek-ortam/olcum.lock; t0=$(date +%s)
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit (3600 sn)" >> $OUT; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · $(yuk)" >> $OUT
for n in $(seq 1 40); do awk '{exit !($1 > 2.0)}' /proc/loadavg || break; sleep 15; done; echo "yük beklemesi bitti $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
i=0
for ad in taban yeni yeni taban; do i=$((i+1)); [ $ad = taban ] && R=$T || R=$Y
  rm -rf $V && mkdir -p $V/backups && cp -a /root/destek-ortam/temiz-100k/data $V/data && sync || exit 1
  for n in $(seq 1 40); do awk '{exit !($1 > 1.0)}' /proc/loadavg || break; sleep 15; done
  onc=$(cut -d' ' -f1 /proc/loadavg); gec=$(awk -v y=$onc 'BEGIN{print (y > 2.0) ? "GEÇERSİZ (başta yük > 2)" : "GEÇERLİ (başta yük ≤ 2)"}')
  echo "=== $i $ad · $(date -u +%H:%M:%S) · başta yük $onc · $gec" >> $OUT
  (cd $R && timeout -k 5 1500 node --disable-warning=ExperimentalWarning $P $R $V $D/k-$i-$ad.json $N > $D/k-$i-$ad.log 2>&1)
  echo "çıkış $? · $(tail -1 $D/k-$i-$ad.log) · sonda yük $(cut -d' ' -f1-3 /proc/loadavg) (ölçülen sürecin kendi yükü dahil)" >> $OUT
  echo "  dış süreçler (işlemci > %5, ölçüm dışı): $(ps -eo pcpu,args --sort=-pcpu | awk 'NR>1 && $1>5 && $0 !~ /olc-iki/ {printf "%s %s; ", $1, substr($2,1,40)}' | head -c 300)" >> $OUT
done
rm -rf $V; echo "bitti $(date -u +%H:%M:%S)" >> $OUT
