#!/bin/bash
# SON KOD — zincir D: mutasyon iki TZ → v2.5.0 sınıf iki TZ → ekran senaryoları (UTC) → kâhinler (yeni iki TZ + taban UTC).
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/kilit-k1
L=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/olcum.lock
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a532fd824fd23d232
cd $W || exit 1
run() { local ad=$1 tz=$2 lim=$3; shift 3; TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 KANIT_DIR=$S/kanit timeout -k 5 $lim flock -s -w 3600 $L node tools/kanit.mjs kos $ad -- "$@" > $S/$ad.log 2>&1; echo "$ad çıkış $?"; }
run kilit-son-mutasyon-utc UTC 1500 node test/kilit-mutasyon-251.mjs --kopya /dev/shm/kilit-k1/mut
run kilit-son-mutasyon-ist Europe/Istanbul 1500 node test/kilit-mutasyon-251.mjs --kopya /dev/shm/kilit-k1/mut
run kilit-son-v250-sinif-utc UTC 900 node test/kilit-v250-sinif.mjs --eski /dev/shm/kilit-k1/v250
run kilit-son-v250-sinif-ist Europe/Istanbul 900 node test/kilit-v250-sinif.mjs --eski /dev/shm/kilit-k1/v250
for s in senaryo-kilit-kural-farki-251 senaryo-acilis-duzeni-250 senaryo-c7b-kabul-250 senaryo-acilis-olabilir-250 senaryo-donem-kilidi-ilerleme-250; do
  run kilit-son-e2e-$s UTC 900 node test/e2e/$s.mjs
done
for which in cari defter; do
  run kilit-son-kahin-$which-utc UTC 1800 npm run test:kahin-$which
  run kilit-son-kahin-$which-ist Europe/Istanbul 1800 npm run test:kahin-$which
done
cd /dev/shm/kilit-k1/eski || exit 1
for which in cari defter; do
  TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 timeout -k 5 1800 flock -s -w 3600 $L npm run test:kahin-$which > $S/kilit-taban-kahin-$which-utc.log 2>&1
  echo "taban kahin-$which-utc çıkış $?"
done
