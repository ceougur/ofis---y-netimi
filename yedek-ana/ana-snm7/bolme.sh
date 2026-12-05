#!/bin/bash
# ANA OTURUM — DALGA 1 hız yavaşlamasının hangi parçadan geldiğini bulma (ders 53 (a)): zincirdeki ara birleşimler aynı veriyle, dönüşümlü sırayla.
# Yollar: kilitli cari kartı, kilitli YAZIM bağlı iade (devirsiz kip) ve devirli takvim / zil (devirli kip).
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
K=$SP/ana-snm7/bolme; A=/home/user/ofis---y-netimi; H=/dev/shm/ana-hiz-hazir; V=/dev/shm/ana-bs-veri; OUT=$K/bolme.txt
mkdir -p $K /dev/shm/ana-hiz-tmp || exit 1
OLCUM_PAROLA=$(python3 -I -c "import re,sys;print(re.search(r'const PASS = \"([^\"]+)\"', open(sys.argv[1]).read()).group(1))" $SP/ana-kabul/betik/olc-kart.mjs) || exit 1
export OLCUM_PAROLA HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=/dev/shm/ana-hiz-tmp
# ad:commit — 0 = taban (a6261f7c4 ≡ 35c7f3236 sunucu), 1 = +4b-3, 2 = +D4c2, 3 = +H1 +KC-36, 4 = +D5T2 +D4c3, 5 = +4b-4 (snm7)
LISTE="0:35c7f3236 1:ec6eb3cbc 2:0309576f0 3:fddd92c56 4:feae49fcc 5:5ac280c87"
for x in $LISTE; do n=${x%%:*}; c=${x#*:}; W=/dev/shm/ana-bs-$n
  if [ ! -d $W ]; then git -C $A worktree add --detach --no-checkout $W $c >/dev/null 2>&1 && git -C $W sparse-checkout set server client test package.json >/dev/null 2>&1 && git -C $W checkout -q && ln -s $A/node_modules $W/node_modules || exit 1; fi
  for f in test/devir-hiz-hazirlik.mjs test/devir-hiz-olcum.mjs; do [ -f $W/$f ] || cp /dev/shm/ana-snm7/$f $W/$f || exit 1; done
done
yuk() { echo "yük $(cut -d' ' -f1-3 /proc/loadavg)$(awk '{if ($1 > 2.0) print " · GEÇERSİZ (yük > 2)"}' /proc/loadavg)"; }
echo "BÖLME · $(date -u +%H:%M:%S) · $(free -g | awk 'NR==2{print "bellek boş "$7" GB"}')" > $OUT
exec 9>$SP/olcum.lock
flock -x -w 3600 9 || { echo "ÖLÇÜLMEDİ — kilit" >> $OUT; exit 3; }
echo "özel kilit alındı $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
taze() { rm -rf $V && mkdir -p $V && cp -a $H/data $V/data && sync; }
for tur in 1 2; do
  if [ $tur = 1 ]; then SIRA="0 1 2 3 4 5"; else SIRA="5 4 3 2 1 0"; fi
  for n in $SIRA; do R=/dev/shm/ana-bs-$n; taze || exit 1
    echo "=== devirsiz tur $tur parça $n · $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
    timeout -k 5 900 node --disable-warning=ExperimentalWarning $SP/ana-snm7/hiz/olc-k4b4.mjs $R $V devirsiz 3 >> $OUT 2>&1; echo "çıkış $?" >> $OUT
    taze || exit 1
    ( cd $R && timeout -k 5 1200 node --disable-warning=ExperimentalWarning test/devir-hiz-olcum.mjs $V/data 2026-12-31 2027-01-10 001 devir > $K/devir-$tur-$n.json 2> $K/devir-$tur-$n.log ); echo "devir çıkış $?" >> $OUT
    echo "=== devirli tur $tur parça $n · $(date -u +%H:%M:%S) · $(yuk)" >> $OUT
    timeout -k 5 900 node --disable-warning=ExperimentalWarning $SP/ana-snm7/hiz/olc-k4b4.mjs $R $V devirli 3 >> $OUT 2>&1; echo "çıkış $?" >> $OUT
  done
done
rm -rf $V
echo "bitti $(date -u +%H:%M:%S)" >> $OUT
