#!/bin/bash
# KTB kâhin karşılaştırması: taban (/dev/shm/ktb-eski) ↔ KTB ağacı; iki TZ; cari + defter kâhini + muhasebe sürücüsü (devirli senaryolar, iki parça).
O=/root/destek-ortam/ktb/kahin
mkdir -p $O /dev/shm/ktb-tmp || exit 1
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a0d63a48de412f5ec
ESKI=/dev/shm/ktb-eski
DEVIRLI_A=gp04,gp05,rastgele-1,rastgele-2,rastgele-3,rastgele-7,s04,s122,s123,s124a,s124b,s125,s126,s127,s128,s129,s130,s131,s132,s133,s134,s135,s136a,s137a,s137b,s137c,s137d,s138a,s139a,s139b,s140,s141,s142
DEVIRLI_B=s143a,s143b,s145,s146a,s147,s148a,s148b,s149a,s149b,s150,s151,s152,s155,s156,s163,s164,s165,s166,s167,s168,s171,s21,s22,s23,s24,s25,s26a,s26b,s27,s28,s29,s31,s32,s34,s39,s45,s46,s47,s48,s50,s56,s63,s66,s72,s73
kos() { # kos <ad> <ağaç> <TZ> <komut...>
  ad=$1; agac=$2; tz=$3; shift 3
  ( cd $agac && TMPDIR=/dev/shm/ktb-tmp TZ=$tz HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$O/kanit \
    timeout -k 5 1800 bash /root/destek-ortam/yuk-kilit.sh node $YENI/tools/kanit.mjs kos "$ad" -- "$@" ) > $O/$ad.txt 2>&1
  echo "$ad: $(grep -E "^\[kanit\] $ad" $O/$ad.txt | tail -1 | cut -c1-200)"
}
for tz in ${TZLER:-UTC Europe/Istanbul}; do
  s=$(echo $tz | tr -dc 'A-Za-z' | head -c3)
  for taraf in eski yeni; do
    agac=$([ $taraf = eski ] && echo $ESKI || echo $YENI)
    kos kahin-cari-$taraf-$s $agac $tz node --disable-warning=ExperimentalWarning test/bagimsiz/cari/kos.mjs
    kos kahin-defter-$taraf-$s $agac $tz node --disable-warning=ExperimentalWarning test/bagimsiz/defter/kos.mjs
    kos surucu-a-$taraf-$s $agac $tz node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo $DEVIRLI_A --tz $tz --cikti $O/surucu-a-$taraf-$s --program $agac
    kos surucu-b-$taraf-$s $agac $tz node --disable-warning=ExperimentalWarning test/bagimsiz/muhasebe-surucu/kos.mjs --senaryo $DEVIRLI_B --tz $tz --cikti $O/surucu-b-$taraf-$s --program $agac
  done
done
echo BITTI
