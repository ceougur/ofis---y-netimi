#!/bin/bash
# 2.5.2 ana oturum — BKT-3 dar kontrol ORTA-A (ve DÜŞÜK-1 R) YENİDEN ÜRETİMİ (ders 16): ajanın betiği (dk-bkt3/prob-canli.mjs) ANA OTURUMUN kendi
# kopyalarında; YENİ = t252-bkt3-birlesim (f1a325716), ESKİ = birinci ebeveyn 1be55d8c7; iki TZ. Yük > 4 ise başlamaz (exit 3).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
ANA=/home/user/ofis---y-netimi
D=$SP/k252-dkbkt3
YENI=/dev/shm/ana-dkbkt3-yeni; ESKI=/dev/shm/ana-dkbkt3-eski
kur() { [ -e $1/server/app.mjs ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $1 $2 && git -C $1 sparse-checkout set server client test tools package.json package-lock.json && git -C $1 checkout -q && ln -s $ANA/node_modules $1/node_modules; }
kur $YENI t252-bkt3-birlesim || exit 1
kur $ESKI 1be55d8c7 || exit 1
echo "YENİ $(git -C $YENI rev-parse --short HEAD) · ESKİ $(git -C $ESKI rev-parse --short HEAD)"
if awk '{exit !($1 > 4.0)}' /proc/loadavg; then echo "YÜK YÜKSEK ($(cut -d' ' -f1-3 /proc/loadavg)) — başlamadı"; exit 3; fi
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$SP/pw-1194 TMPDIR=/dev/shm/ana-dkbkt3-tmp
mkdir -p $TMPDIR $D/ekran || exit 1
for P in ${PROBLAR:-T}; do
  for tz in UTC Europe/Istanbul; do t=$(echo $tz | tr '/' '-')
    for k in yeni eski; do R=$YENI; [ $k = eski ] && R=$ESKI
      echo "=== $P $k $tz başla $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)"
      TZ=$tz DEPO=$R PROB=$P EKRAN_DIR=$D/ekran/$P-$k-$t timeout -k 5 900 node $SP/dk-bkt3/prob-canli.mjs > $D/$P-$k-$t.txt 2>&1; echo "çıkış $?"
      grep -E "SONUÇ|sayfa hataları" $D/$P-$k-$t.txt | cut -c1-300
    done
  done
done
echo YENIDEN BITTI
