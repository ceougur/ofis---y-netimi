#!/bin/bash
# Ana oturum yeniden koşusu KİLİT 4b-4 (ders 16): birleşik ağaç /dev/shm/ana-snm7 (t252-snm7 = snm6 + k4b4-uc)
# eski = /dev/shm/ana-snm (fddd92c56 = t252-k4b4-taban; yeni test + YENİ model kopyalanır: "yeni model + eski kod" kırmızısı, sonra geri alınır)
# 1 yeni testler iki TZ + e2e kilit4b3 iki TZ; 2 eski kırmızı iki TZ; 3/4 mutasyon A/B (UTC); 5/6 kâhin UTC/IST; tNN tam npm test parçası (UTC)
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$S/ana-snm7; Y=/dev/shm/ana-snm7; E=/dev/shm/ana-snm; L=$S/yuk-kilit.sh; A=/home/user/ofis---y-netimi
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=$S/pw-1194 KANIT_DIR=$K/kanit LANG=C.UTF-8
mkdir -p /dev/shm/ana-snm7-tmp $K/kanit $K/cikti; export TMPDIR=/dev/shm/ana-snm7-tmp
echo "parça $1 başla $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
YT="test/kilit4b4-iade-kart-252.test.mjs test/mutabakat-yil-donumu.test.mjs"
kos() { # kos <ad> <sn> <komut...>  (bulunulan klasörde, TZ dışarıdan)
  local ad=$1 sn=$2; shift 2
  bash $L timeout -k 5 $sn node $A/tools/kanit.mjs kos "snm7-$ad" -- "$@" > $K/cikti/$ad.out 2>&1; local rc=$?
  echo "$ad çıkış $rc :: $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' $K/cikti/$ad.out | tr '\n' ' ') $(grep -m1 -E '^\[kanit\]' $K/cikti/$ad.out | cut -c1-140)" >> $K/ozet.txt; return $rc
}
case "$1" in
1) cd $Y || exit 1
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}; export TZ=$tz
     for f in $YT; do b=$(basename $f .test.mjs); kos yeni-$b-$n 1500 node --test --test-concurrency=1 $f; done
     mkdir -p $K/ekran/k4b3-$n; EKRAN_DIR=$K/ekran/k4b3-$n kos e2e-k4b3-$n 1500 node --disable-warning=ExperimentalWarning test/e2e/senaryo-kilit4b3-252.mjs
   done;;
2) [ -z "$(git -C $E status --porcelain --untracked-files=no)" ] || { echo "eski kopya temiz değil" >> $K/ozet.txt; exit 1; }
   cp $Y/test/kilit4b4-iade-kart-252.test.mjs $E/test/ && cp $Y/test/mutabakat/motor.mjs $E/test/mutabakat/motor.mjs || exit 1
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}; export TZ=$tz; cd $E
     for f in $YT; do b=$(basename $f .test.mjs); kos eski-$b-$n 1500 node --test --test-concurrency=1 $f; done
   done
   git -C $E checkout -- test/mutabakat/motor.mjs && rm -f $E/test/kilit4b4-iade-kart-252.test.mjs;;
3) cd $Y && export TZ=UTC && kos mut-A 1750 node test/kilit-mutasyon-251.mjs --kopya /dev/shm/ana-mut7a --kur --secim W6,W7,W8,W9,W10,W11,X1,X2,X3,X4,X5,X6;;
4) cd $Y && export TZ=UTC && kos mut-B 1750 node test/kilit-mutasyon-251.mjs --kopya /dev/shm/ana-mut7b --kur --secim W1,W3,W4,W5,W12,W13,Z1,Z2,Z3;;
5|6) cd $Y || exit 1; [ $1 = 5 ] && export TZ=UTC || export TZ=Europe/Istanbul; n=${TZ//\//-}
   kos kahin-cari-$n 1750 npm run test:kahin-cari; kos kahin-defter-$n 900 npm run test:kahin-defter;;
7) # model değişikliğinin dişi (rapor §1 tablo satır 1): YENİ model + t252-k4b3-taban (kural yok) → 0/2 beklenir (program 668,30 / 478,25 · model 1.402,50 / 956,51)
   M=/dev/shm/ana-k4b3-taban; [ -d $M ] || { git -C $A worktree add --detach $M t252-k4b3-taban >/dev/null 2>&1 && ln -s $A/node_modules $M/node_modules; } || exit 1
   cp $Y/test/mutabakat/motor.mjs $M/test/mutabakat/motor.mjs || exit 1
   for tz in UTC Europe/Istanbul; do n=${tz//\//-}; export TZ=$tz; cd $M && kos k4b3taban-yil-donumu-$n 1500 node --test --test-concurrency=1 test/mutabakat-yil-donumu.test.mjs; done
   cd $A && git worktree remove --force $M;;
t*) p=${1#t}; cd $Y || exit 1; export TZ=UTC
   kos tam-p$p 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 $(cat $K/tam-parca-$p);;
esac
echo "parça $1 bitti $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> $K/ozet.txt
