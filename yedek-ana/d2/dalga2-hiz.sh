#!/bin/bash
# DALGA 2 HIZ KABUL (ana oturum; ders 15 / 47 / 52 / 53 (a)): TABAN = çalışma dalı kodu (/dev/shm/d2-taban), YENİ = sınama dalga2-sinama (/dev/shm/ana-snm8).
# Ölçüm programları ajanların kanıtından (d4a14-hiz/olc13.mjs: Alacak Yaşlandırma, Nakit Akışı, Genel Bakış, devir ön izleme / kuru koşu / takas;
# d4c4-betik/olc-d4c4b.mjs: Genel Bakış, Kasa, KDV Mahsup Fişi GET, KDV Özeti, devir ön izleme kilitsiz / kilitli, Dönem Kilidi kaldır, Şirket Verisini Sıfırla) — ana oturum KENDİ verisiyle koşar.
# Veri /root/destek-ortam/temiz-100k (veri-100k.sh, 05.12 18:26), her koşu TAZE kopya, sıra ABBA, TZ=UTC; özel kilit; yük > 2 koşu GEÇERSİZ.
# Çalıştır: bash dalga2-hiz.sh a|b
D=/tmp/claude-0/s/464153500745/scratchpad/d2/hiz; A=/home/user/ofis---y-netimi; T=/dev/shm/d2-taban; Y=/dev/shm/ana-snm8; V=/dev/shm/d2-hiz-veri
OUT=$D/hiz-$1.txt; mkdir -p /dev/shm/d2-hiz-tmp || exit 1
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=/dev/shm/d2-hiz-tmp
OLCUM_PAROLA=$(openssl rand -hex 16) || exit 1; export OLCUM_PAROLA
if [ ! -d $T ]; then git -C $A worktree add --detach $T HEAD >/dev/null 2>&1 && ln -s $A/node_modules $T/node_modules || exit 1; fi
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)$(awk '{if ($1 > 2.0) print " · GEÇERSİZ (yük > 2)"}' /proc/loadavg)"; }
echo "HIZ DALGA 2 parça $1 · $(date -u +%H:%M:%S) · taban $(git -C $T rev-parse --short HEAD) · yeni $(git -C $Y rev-parse --short HEAD) · bellek boş $(free -g | awk 'NR==2{print $7}') GB" > $OUT
exec 9>/root/destek-ortam/olcum.lock; t0=$(date +%s)
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit (3600 sn)" >> $OUT; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · bekleme $(( $(date +%s) - t0 )) sn · $(yuk)" >> $OUT
for n in $(seq 1 40); do awk '{exit !($1 > 2.0)}' /proc/loadavg || break; sleep 15; done; echo "yük beklemesi bitti $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
i=0
for ad in taban yeni yeni taban; do i=$((i+1)); [ $ad = taban ] && R=$T || R=$Y
  rm -rf $V && mkdir -p $V/backups && cp -a /root/destek-ortam/temiz-100k/data $V/data && sync || exit 1
  echo "=== $i $ad · $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
  if [ "$1" = a ]; then timeout -k 5 1700 node --disable-warning=ExperimentalWarning $D/olc13.mjs $R $V $D/a-$i-$ad.json > $D/a-$i-$ad.log 2>&1
  else (cd $R && timeout -k 5 900 node --disable-warning=ExperimentalWarning $D/olc-d4c4b.mjs $R $V 5 > $D/b-$i-$ad.json 2> $D/b-$i-$ad.err); fi
  echo "çıkış $? · sonda $(yuk)" >> $OUT
done
rm -rf $V; echo "bitti $(date -u +%H:%M:%S)" >> $OUT
