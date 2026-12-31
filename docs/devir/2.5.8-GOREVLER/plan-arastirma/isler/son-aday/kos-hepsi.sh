S=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-aday; cd $S/kopya || exit 1
export TMPDIR=$S/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 TZ=UTC NODE_NO_WARNINGS=1
b=$(date +%s); ESKI=$S/eski256 timeout 700 node test/e2e/senaryo-d5t2-devirsiz.mjs > $S/out/t2-256.out 2>&1; echo "yamalı 2.5.6 çıkış $? · $(( $(date +%s)-b )) sn · $(tail -1 $S/out/t2-256.out)"
b=$(date +%s); ESKI=$S/eski256 timeout 700 node test/e2e/asil-d5t2.mjs > $S/out/t2-asil-256.out 2>&1; echo "asıl 2.5.6 çıkış $? · $(( $(date +%s)-b )) sn · $(tail -1 $S/out/t2-asil-256.out)"
b=$(date +%s); timeout 600 node test/mutabakat/kos.mjs --islem 10000 --tohum 11 --tohumlar 1 --bolum 8600-8600 > $S/out/onek-8600.out 2>&1; echo "önek 8600 çıkış $? · $(( $(date +%s)-b )) sn"
b=$(date +%s); timeout 900 node test/mutabakat/kos.mjs --islem 10000 --tohum 11 --tohumlar 1 --bolum 9290-9310 > $S/out/onek-9300.out 2>&1; echo "önek 9290-9310 çıkış $? · $(( $(date +%s)-b )) sn"
