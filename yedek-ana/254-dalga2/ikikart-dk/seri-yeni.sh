#!/bin/bash
# seri-yeni.sh <yeni ağaç> <etiket> <profil:tohum:adet:kilit>… — bağımsız kontrolün rastgele müşterileri yeni kodla devirsiz + devirli; eski kodun çıktısı incelemecinin kaydından (aynı betik)
K=$1; E=$2; shift 2; D=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk; R=/root/destek-ortam/dk-ikikart/tmp; cd $D || exit 1; mkdir -p cikti
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 NODE_PATH=/home/user/ofis---y-netimi/node_modules TZ=Europe/Istanbul
for x in "$@"; do ( IFS=: read p t n k <<<"$x"; T=$D/tmp-$E-$p$t; mkdir -p $T
  for y in devirsiz devirli; do TMPDIR=$T PROFIL=$p KOD=$K ONCELIK=3 YER_BEKLE=3600 bash /root/destek-ortam/yuk-yer.sh timeout -k 5 595 node dk.mjs kos $y $t $n $k cikti/$E-$p$t-$y.json; echo "çıkış $?"; done > cikti/$E-$p$t.log 2>&1
  N=40 node dk.mjs kars cikti/$E-$p$t-devirsiz.json $R/eski-$p$t.json cikti/$E-$p$t-devirli.json >> cikti/$E-$p$t.log 2>&1; rm -rf "$T" ) & done; wait
for x in "$@"; do IFS=: read p t n k <<<"$x"; echo "## $p$t"; cut -c1-420 cikti/$E-$p$t.log; done
