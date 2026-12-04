#!/bin/bash
# Ana oturum yeniden koşusu (ders 16): D4a TUR 12 + D5 TUR 1 BİRLEŞİK sınama ağacı /dev/shm/ana-a12 (7a2b6adc8). $1 = parça: 1 yeni testler iki TZ; 2 eski kod kırmızısı; 3 komşu UTC p1; 4 komşu UTC p2; 5 D5 e2e (birleşik ağaçta, UTC)
K=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/k252-a12
Y=/dev/shm/ana-a12; E=/dev/shm/ana-a12-eski; L=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/yuk-kilit.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/pw-1194 KANIT_DIR=$K/kanit
mkdir -p /dev/shm/ana-a12-tmp $K/kanit; export TMPDIR=/dev/shm/ana-a12-tmp
echo "parça $1 başla $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
T5="test/devir-d4a12-is5.test.mjs test/devir-d4a1-taban.test.mjs test/devir-d4a4-kilit-istisna.test.mjs"
TAR="test/devir-d5-saf.test.mjs test/yazim-duzeni.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs"
case "$1" in
1) cd $Y || exit 1
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}
     TZ=$tz bash $L timeout -k 5 1200 node tools/kanit.mjs kos a12-is5-$n -- node --test --test-concurrency=1 $T5 > /dev/null 2>&1; echo "is5 $n $?" >> $K/ozet.txt
     TZ=$tz bash $L timeout -k 5 1200 node tools/kanit.mjs kos a12-tarayici-$n -- node --test --test-concurrency=1 $TAR > /dev/null 2>&1; echo "tarayici $n $?" >> $K/ozet.txt
   done;;
2) if [ ! -d $E ]; then git -C /home/user/ofis---y-netimi worktree add --detach --no-checkout $E 4c27bbf25 > /dev/null 2>&1 && git -C $E sparse-checkout set server client test tools docs/kilavuz .claude package.json package-lock.json && git -C $E checkout -q && ln -s /home/user/ofis---y-netimi/node_modules $E/node_modules || exit 1; fi
   cp $Y/test/devir-d4a12-is5.test.mjs $E/test/ && cd $E || exit 1
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}
     TZ=$tz bash $L timeout -k 5 1200 node tools/kanit.mjs kos a12-eski-is5-$n -- node --test --test-concurrency=1 test/devir-d4a12-is5.test.mjs > $K/eski-is5-$n.out 2>&1; echo "ESKİ is5 $n $?" >> $K/ozet.txt
   done;;
3|4) cd $Y || exit 1; LS=$Y/docs/kanit/2026-12-04/d4a12-komsu/komsu-liste-komsu-utc.txt; N=$(wc -l < $LS); H=$(( N / 2 ))
   if [ "$1" = 3 ]; then mapfile -t F < <(sed -n "1,${H}p" $LS); p=1; else mapfile -t F < <(sed -n "$((H + 1)),${N}p" $LS); p=2; fi
   TZ=UTC bash $L timeout -k 5 1800 node tools/kanit.mjs kos a12-komsu-UTC-p$p -- node --test --test-concurrency=1 "${F[@]}" > /dev/null 2>&1; echo "komsu UTC p$p (${#F[@]} dosya) $?" >> $K/ozet.txt;;
5) cd $Y || exit 1; export TZ=UTC
   EKRAN_DIR=$K/ekran-d5 bash $L timeout -k 5 1500 node tools/kanit.mjs kos a12-d5-devir-UTC -- node test/e2e/senaryo-d5-devir-252.mjs > /dev/null 2>&1; echo "d5 devir e2e $?" >> $K/ozet.txt
   D5_V251=/dev/shm/ana-d5-v251 bash $L timeout -k 5 1500 node tools/kanit.mjs kos a12-d5-v251-UTC -- node test/e2e/senaryo-d5-v251-devir-252.mjs > /dev/null 2>&1; echo "d5 v251 e2e $?" >> $K/ozet.txt
   D5_DOM_OUT=$K/dom-a12-UTC.json bash $L timeout -k 5 1500 node tools/kanit.mjs kos a12-d5-dom-UTC -- node test/e2e/senaryo-d5-devirsiz-dom-252.mjs > /dev/null 2>&1; echo "d5 dom $?" >> $K/ozet.txt;;
esac
echo "parça $1 bitti $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
