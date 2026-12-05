#!/bin/bash
# ANA OTURUM — DALGA 1 birleşiminin HIZ KABUL ÖLÇÜMÜ (ders 53 (a): değişen her yol; ders 15 / 52: özel kilit, yük ≤ 2; ders 47).
# TABAN = çalışma dalının kodu (birleşimden önce) /dev/shm/ana-d1-once ; YENİ = sınama ağacı t252-snm7 /dev/shm/ana-snm7.
# Ölçüm betiği: KİLİT 4b-4'ün kanıtındaki olc-k4b4.mjs (4b-3 betiği + iade yolları; kip devirsiz / devirli) — ana oturum kendi kopyasında, kendi verisiyle koşar.
# Parçalar (her biri ≤ 30 dk): a = devirsiz ABBA; b = takaslı devir + devirli ABBA; c = 001 Devri Yenile (yalnız yeni — eskide 001 yenilenemiyordu).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/ana-snm7/hiz; YENI=/dev/shm/ana-snm7; TABAN=/dev/shm/ana-d1-once; A=/home/user/ofis---y-netimi
H=/dev/shm/ana-hiz-hazir; V=/dev/shm/ana-hiz-veri; OUT=$K/hiz-$1.txt
mkdir -p $K /dev/shm/ana-hiz-tmp || exit 1
OLCUM_PAROLA=$(python3 -I -c "import re,sys;print(re.search(r'const PASS = \"([^\"]+)\"', open(sys.argv[1]).read()).group(1))" $SP/ana-kabul/betik/olc-kart.mjs) || exit 1
export OLCUM_PAROLA HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=/dev/shm/ana-hiz-tmp
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)$(awk '{if ($1 > 2.0) print " · GEÇERSİZ (yük > 2)"}' /proc/loadavg)"; }
if [ ! -d $TABAN ]; then git -C $A worktree add --detach $TABAN HEAD >/dev/null 2>&1 && ln -s $A/node_modules $TABAN/node_modules || exit 1; fi
for f in test/devir-hiz-hazirlik.mjs test/devir-hiz-olcum.mjs; do [ -f $TABAN/$f ] || cp $YENI/$f $TABAN/$f || exit 1; done
[ -f $K/olc-k4b4.mjs ] || cp $YENI/docs/kanit/2026-12-05/kilit4b4-hiz-olc-k4b4.mjs.txt $K/olc-k4b4.mjs || exit 1
echo "HIZ DALGA 1 parça $1 · nproc $(nproc) · $(date -u +%H:%M:%S) · taban $(git -C $TABAN rev-parse --short HEAD) · yeni $(git -C $YENI rev-parse --short HEAD) · $(free -g | awk 'NR==2{print "bellek boş "$7" GB"}')" > $OUT
if [ ! -f $H/data/destekofis.sqlite ]; then
  rm -rf $H && mkdir -p $H && cp -a $SP/ana-kabul/temiz-100k/data $H/data || exit 1
  ( cd $TABAN && bash $SP/yuk-kilit.sh timeout -k 5 1500 node --disable-warning=ExperimentalWarning test/devir-hiz-hazirlik.mjs $H/data 2026-12-31 2027-01-10 ) >> $OUT 2>&1
  echo "hazırlık çıkış $? · $(date -u +%H:%M:%S)" >> $OUT; rm -rf $H/backups-hazirlik
fi
exec 9>$SP/olcum.lock
echo "özel kilit bekleniyor $(date -u +%H:%M:%S)" >> $OUT
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit (3600 sn)" >> $OUT; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
for n in $(seq 1 40); do awk '{exit !($1 > 2.0)}' /proc/loadavg || break; sleep 15; done; echo "yük beklemesi bitti $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
taze() { rm -rf $V && mkdir -p $V && cp -a $H/data $V/data && sync; }
case "$1" in
a) i=0; for ad in taban yeni yeni taban; do i=$((i+1)); [ $ad = taban ] && R=$TABAN || R=$YENI; taze || exit 1
     echo "=== devirsiz $i $ad · $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
     timeout -k 5 900 node --disable-warning=ExperimentalWarning $K/olc-k4b4.mjs $R $V devirsiz 3 >> $OUT 2>&1; echo "çıkış $? · sonda $(yuk)" >> $OUT
   done;;
b) i=0; for ad in taban yeni yeni taban; do i=$((i+1)); [ $ad = taban ] && R=$TABAN || R=$YENI; taze || exit 1
     echo "=== devir (takaslı) $i $ad · $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
     ( cd $R && timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/devir-hiz-olcum.mjs $V/data 2026-12-31 2027-01-10 001 devir > $K/devir-$i-$ad.json 2> $K/devir-$i-$ad.log ); c=$?
     echo "devir çıkış $c · $(python3 -I -c "import json,sys;d=json.load(open(sys.argv[1]));print('toplam',d['toplamMs'],'enÇok',d['enCokMs'],'iş',(d.get('is') or {}).get('state'))" $K/devir-$i-$ad.json 2>&1 | head -c 400)" >> $OUT
     echo "=== devirli $i $ad · $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
     timeout -k 5 900 node --disable-warning=ExperimentalWarning $K/olc-k4b4.mjs $R $V devirli 3 >> $OUT 2>&1; echo "çıkış $? · sonda $(yuk)" >> $OUT
   done;;
c) for i in 1 2; do taze || exit 1
     echo "=== 001 Devri Yenile $i yeni · $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
     ( cd $YENI && timeout -k 5 1500 node --disable-warning=ExperimentalWarning test/fixtures/d4c3-hiz-olcum.mjs $YENI $V 2026-12-31 2027-01-10 001 3 ) >> $OUT 2>&1; echo "çıkış $? · sonda $(yuk)" >> $OUT
   done;;
esac
rm -rf $V
echo "bitti $(date -u +%H:%M:%S)" >> $OUT
