#!/bin/bash
# 2.5.2 ana oturum — KİLİT SONDASI sürücüsü (BM-DKK4B1-1 (3)). Kod: ESKİ = v2.5.1 (gerçek kod, seyrek kopya), YENİ = t252-k4b1-birlesim (= çalışma dalı kodu).
# Veri: programın kendi ürettiği v2.4.9 fikstürü → 2.5.1 koduyla fiş + kilidi kaldır (2.5.1'in izin verdiği yol). İki saat dilimi. Yük: küçük (bir node süreci).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-sonda; ANA=/home/user/ofis---y-netimi
V251=/dev/shm/k252-sonda-v251; YENI=/dev/shm/k252-sonda-yeni   # 04.12 08:5x: YENİ = çalışma dalının ucu (kilit 4b-1 birleşiminden sonra integrity / ledger-opening / routes/ledger değişti)
mkdir -p /dev/shm/k252-sonda-tmp /dev/shm/k252-sonda-veri
seyrek() { [ -e $1/server/app.mjs ] && return 0
  git -C $ANA worktree add -q --detach --no-checkout $1 $2 && git -C $1 sparse-checkout set server client test tools package.json package-lock.json && git -C $1 checkout -q && ln -s $ANA/node_modules $1/node_modules; }
seyrek $V251 v2.5.1 || { echo "v2.5.1 kopyası kurulamadı"; exit 5; }
seyrek $YENI 7e04a525631317d2bb8f9fe690466c5cf400e022 || { echo "yeni kopya kurulamadı"; exit 5; }
echo "ESKİ $(git -C $V251 rev-parse --short HEAD) · YENİ $(git -C $YENI rev-parse --short HEAD)"
cd $D || exit 1
for tz in UTC Europe/Istanbul; do
  t=$(echo $tz | tr '/' '-'); export TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/k252-sonda-tmp
  ROOT=$V251 timeout -k 5 600 node sonda.mjs T7-$t fis kilit:bos mut kf || exit 1
  ROOT=$V251 BASE=T7-$t timeout -k 5 600 node sonda.mjs T7-eski-ters-$t mut kf ters:son mut kf || exit 1
  ROOT=$YENI YENI=1 BASE=T7-$t timeout -k 5 600 node sonda.mjs T7-yeni-ters-$t mut kf ters:son mut kf || exit 1
  ROOT=$YENI YENI=1 BASE=T7-$t timeout -k 5 600 node sonda.mjs T7-yeni-kilit-$t kilit:2025-09-30 kf kilit:2025-12-30 kf kilit:2025-12-31 kf mut || exit 1
  ROOT=$YENI YENI=1 BASE=T7-yeni-ters-$t timeout -k 5 600 node sonda.mjs T7-yeni-ters-kilit-$t kilit:2025-12-31 kf fis mut || exit 1
done
echo SONDA BITTI
