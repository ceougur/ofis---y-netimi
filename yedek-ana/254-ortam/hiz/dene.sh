#!/bin/bash
# Üç ek hız betiğinin KÜÇÜK denemesi (çalışıyor mu); ölçüm değildir. dene.sh <kod kökü>
R=$1; B=/root/destek-ortam/254-hazirlik/hiz; D=$B/dene; rm -rf "$D/veri"; mkdir -p "$D/tmp" "$D/veri"; cd "$R" || exit 1
export TMPDIR=$D/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1 KOK=$R TZ=Europe/Istanbul ONCELIK=8 YER_BEKLE=5400
PW=$(node -e 'import(process.argv[1]).then(m => console.log(m.ADMIN_PASSWORD))' "$R/test/helpers.mjs")
bash /root/destek-ortam/yuk-yer.sh timeout -k 5 400 bash -c "node $B/hiz-hatirlatma.mjs $D/h.json 60 > $D/h.out 2>&1; echo çıkış \$? >> $D/h.out; node $B/dene-veri.mjs $D/veri > $D/v.out 2>&1; echo çıkış \$? >> $D/v.out; CO=\$(cat $D/veri/sirket.txt) PASS='$PW' node $B/hiz-yenile.mjs $R $D/veri $D/y.json > $D/y.out 2>&1; echo çıkış \$? >> $D/y.out; node $B/hiz-ekran.mjs $D/e.json 90 > $D/e.out 2>&1; echo çıkış \$? >> $D/e.out"
for f in h v y e; do echo "== $f"; tail -30 $D/$f.out | cut -c1-260; done
