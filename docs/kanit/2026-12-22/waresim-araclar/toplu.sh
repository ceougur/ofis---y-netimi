#!/bin/bash
# Tek yerde sırayla: komşu testler → sözdizimi → eski kodda ekran → birim mutantları → ekran mutantları. Süre sınırı her adımda ayrı.
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/waresim/tmp KANIT_DIR=/root/destek-ortam/waresim/kanit PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
A=/home/user/ofis---y-netimi/.claude/worktrees/agent-a2c1365b2a27ac265; O=/root/destek-ortam/waresim
N="node --disable-warning=ExperimentalWarning"
kos() { timeout -k 5 $1 node tools/kanit.mjs kos waresim-$2 -- "${@:3}" > $O/$2.txt 2>&1; echo "$(tail -1 $O/$2.txt | cut -c1-260)"; }
case $1 in
komsu) cd $A || exit 1
  for tz in UTC Europe/Istanbul; do TZ=$tz kos 120 birim-son-${tz##*/} $N --test test/wa-resim-254.test.mjs; done
  kos 900 komsu $N --test --test-concurrency=2 test/{static,documents,license,baslarken-244,mobil-247,whatsapp-213,tablo-hucre-bicim,form-izolasyon,yazim-duzeni,lisans-servisi-izolasyonu,platform-tasinabilirlik,ci-kapi-listesi,kanit-araci}.test.mjs
  kos 120 sozdizimi npm run check;;
ekran) cd $A || exit 1
  TZ=UTC kos 600 ekran-son-UTC $N test/e2e/senaryo-wa-resim-254.mjs
  TZ=Europe/Istanbul kos 600 ekran-son-Istanbul $N test/e2e/senaryo-wa-resim-254.mjs
  cp test/e2e/senaryo-wa-resim-254.mjs $O/eski/test/e2e/; cp test/wa-resim-254.test.mjs $O/eski/test/; cd $O/eski; kos 600 ekran-eski $N test/e2e/senaryo-wa-resim-254.mjs;;
mutant) cd $O/mut || exit 1; git checkout -q -- . ; git checkout -q --detach $(git -C $A rev-parse HEAD)
  for m in $2; do python3 -I $O/mutant.py $m || { echo "$m UYGULANAMADI"; continue; }
    if [ ${m:0:1} = u ]; then kos 200 mut-$m $N --test test/wa-resim-254.test.mjs; else kos 420 mut-$m $N test/e2e/senaryo-wa-resim-254.mjs; fi
    git checkout -q -- client server; done;;
e2e) cd $A || exit 1; kos 1500 $2 $N test/e2e/$3;;
esac
echo BITTI
