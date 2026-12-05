#!/bin/bash
# Ana oturum yeniden koşusu D4c TUR 3 (ders 16): birleşik ağaç /dev/shm/ana-snm6 (t252-snm6 = snm5 + d4c3-uc + komşu yaması)
# eski = /dev/shm/ana-d4c3-eski (t252-d4c3-taban; yeni testler + d4c3 fikstürleri kopyalanır — ders 23 / 51)
# parça 1 yeni testler iki TZ; 2 eski kod kırmızısı iki TZ; 3/4/5 komşu p1/p2/p3 iki TZ (--test-concurrency=1)
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$S/ana-snm6; Y=/dev/shm/ana-snm6; E=/dev/shm/ana-d4c3-eski; L=$S/yuk-kilit.sh; A=/home/user/ofis---y-netimi
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$S/pw-1194 KANIT_DIR=$K/kanit LANG=C.UTF-8
mkdir -p /dev/shm/ana-snm6-tmp $K/kanit $K/cikti; export TMPDIR=/dev/shm/ana-snm6-tmp
echo "parça $1 başla $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
G_001="test/devir-d4c3-001-yenile.test.mjs test/devir-d4c3-001-yenile-kesinti.test.mjs"
G_b5k1="test/devir-d4c3-b5.test.mjs"; G_g="test/devir-d4c3-g.test.mjs"; G_yaris="test/devir-d4c3-yaris.test.mjs"; G_v251="test/devir-d4c3-v251.test.mjs"
kos() { # kos <ad> <sn> <komut...>  (bulunulan klasörde, TZ dışarıdan)
  local ad=$1 sn=$2; shift 2
  bash $L timeout -k 5 $sn node $A/tools/kanit.mjs kos "snm6-$ad" -- "$@" > $K/cikti/$ad.out 2>&1; local rc=$?
  echo "$ad çıkış $rc :: $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $K/cikti/$ad.out | tr '\n' ' ') $(grep -m1 -E '^\[kanit\]' $K/cikti/$ad.out | cut -c1-140)" >> $K/ozet.txt; return $rc
}
gruplar() { # gruplar <önek> <kök>
  local on=$1 kok=$2
  for tz in UTC Europe/Istanbul; do n=${tz//\//-}; export TZ=$tz; cd $kok || exit 1
    for g in 001 b5k1 g yaris v251; do v=G_$g; kos $on-$g-$n 1200 node --test --test-concurrency=1 ${!v}; done
  done
}
case "$1" in
1) gruplar yeni $Y;;
2) if [ ! -d $E ]; then git -C $A worktree add --detach $E t252-d4c3-taban >/dev/null 2>&1 || exit 1; ln -s $A/node_modules $E/node_modules || exit 1; fi
   for f in $G_001 $G_b5k1 $G_g $G_yaris $G_v251 test/fixtures/d4c3-ortak.mjs test/fixtures/d4c3-b5-ortak.mjs; do cp $Y/$f $E/$f || exit 1; done
   gruplar eski $E;;
3|4|5) p=$(( $1 - 2 )); cd $Y || exit 1
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}; export TZ=$tz
     kos komsu-p$p-$n 1750 node --test --test-concurrency=1 $(cat docs/kanit/2026-12-05/d4c3-komsu-utc-p$p-liste.txt)
   done;;
esac
echo "parça $1 bitti $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
