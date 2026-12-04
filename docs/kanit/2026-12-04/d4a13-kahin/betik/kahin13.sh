#!/bin/bash
# D4a TUR 13 — kâhin karşılaştırması (TUR 12 kahin12.sh'tan). Kullanım: kahin13.sh <yeni|taban> <iş@TZ>...  (iş: cari | defter | surucu). Sürücü parça başına tek TZ (TEST BÖLME, her parça < 30 dk).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a507ce995fd66ff2e
TARAF=$1; shift
case $TARAF in yeni) R=$W;; taban) R=/dev/shm/d4a13-eski;; *) echo "taraf?"; exit 2;; esac
D=$W/docs/kanit/2026-12-04/d4a13-kahin
mkdir -p $D $SP/d4a13/kahin /dev/shm/d4a13-tmp
cd $R || exit 1
for item in "$@"; do
  j=${item%@*}; tz=${item#*@}
  TZA=$(echo $tz | tr '/' '-')
  O=$SP/d4a13/kahin/surucu-$TARAF-$TZA
  case $j in
    cari) C=(npm run test:kahin-cari);;
    defter) C=(npm run test:kahin-defter);;
    surucu) rm -rf $O; C=(node test/bagimsiz/muhasebe-surucu/kos.mjs --program $R --cikti $O --tz $tz --veri /dev/shm/d4a13-tmp/surucu-veri-$TARAF-$TZA);;
  esac
  echo "=== $TARAF $j $tz başla $(date -u +%H:%M:%S) yük $(cat /proc/loadavg)"
  TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/d4a13-tmp KANIT_DIR=$D timeout -k 5 3600 bash $SP/yuk-kilit.sh timeout -k 5 2400 node $W/tools/kanit.mjs kos d4a13-kahin-$j-$TARAF-$TZA -- "${C[@]}" > $D/kahin-$j-$TARAF-$TZA.out.txt 2>&1
  echo "=== $TARAF $j $tz çıkış $? bitiş $(date -u +%H:%M:%S)"
  rm -rf /dev/shm/d4a13-tmp/surucu-veri-$TARAF-$TZA
done
echo "KAHIN13 $TARAF BITTI"
