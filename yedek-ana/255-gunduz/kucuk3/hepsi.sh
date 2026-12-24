#!/bin/bash
# küçük işler: eski kodda kırmızı (F4,F5), yeni kodda bütün senaryo (UTC ve İstanbul), birim testler, gizli kabul
T=/root/destek-ortam/ana-yk/ek-tmp/kucuk3; A=/root/destek-ortam/ana-yk/kucuk-e-255; E=/home/user/ofis---y-netimi/.claude/worktrees/agent-a12531a80d4e42b9a
export LANG=tr_TR.UTF-8 HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 YER_BEKLE=7000 ONCELIK=4
sen() { mkdir -p $T/tmp-$1 $T/resim-$1; cd $A && env TMPDIR=$T/tmp-$1 EKRAN_DIR=$T/resim-$1 "${@:2}" bash /root/destek-ortam/yuk-yer.sh timeout -k 5 900 node test/e2e/senaryo-kucuk-255.mjs > $T/$1.txt 2>&1; echo "$1 çıkış $? · $(tail -1 $T/$1.txt | cut -c1-120)"; }
(sen eski YALNIZ=F4,F5 DEPO=$E) &
(sen utc TZ=UTC; sen ist TZ=Europe/Istanbul) &
(TZ=UTC SURE=400 bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh $A kucuk3-utc test/kucuk-255.test.mjs test/banka-210-ertelenen.test.mjs test/banka-210-gg2-ayar.test.mjs test/banka-220-pos-iz3.test.mjs test/kullanici-yetki-210.test.mjs test/numara-kurali-254.test.mjs test/yazim-duzeni.test.mjs test/platform-tasinabilirlik.test.mjs) &
wait
