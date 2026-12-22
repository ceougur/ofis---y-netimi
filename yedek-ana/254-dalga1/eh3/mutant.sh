#!/usr/bin/env bash
# EH-3 mutantları: kural dosyası ayrı kopyada bozulur, kalıcı test koşulur (beklenen: her biri kırmızı).
K=/root/destek-ortam/ana-yk/eh3-254; M=/root/destek-ortam/ana-yk/eh3-mut; F=server/lib/whatsapp/alici.mjs
[ -d $M ] || { git -C $K worktree add --no-checkout --detach $M HEAD >/dev/null 2>&1; git -C $M sparse-checkout set --no-cone '/*' '!/docs/kanit/'; git -C $M checkout -q; ln -sfn /home/user/ofis---y-netimi/node_modules $M/node_modules; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 TMPDIR=/root/destek-ortam/ana-yk/eh3-tmp
cp $K/test/eh3-yurt-disi-numara-254.test.mjs $M/test/
boz() { cp $K/$F $M/$F; python3 -I - "$M/$F" "$2" "$3" <<'PY' || exit 1
import sys
p,a,b=sys.argv[1:4]; s=open(p,encoding='utf-8').read(); assert s.count(a)==1,(s.count(a),a); open(p,'w',encoding='utf-8').write(s.replace(a,b))
PY
timeout -k 5 100 node --test --test-reporter=tap $M/test/eh3-yurt-disi-numara-254.test.mjs > $TMPDIR/mut-$1.out 2>&1; echo "$1 $(grep -E '^# (pass|fail) ' $TMPDIR/mut-$1.out | tr '\n' ' ') $(grep -cE '^ +not ok' $TMPDIR/mut-$1.out) kırmızı"; }
boz sifirsifir-yok '(?:\+|00)' '(?:\+)'
boz hep-turk 'coded[1].length !== 2' 'true'
boz hic-turk 'coded[1].length !== 2' 'false'
boz kodsuz-sart-yok '!coded && digits' 'digits'
boz en-kisa-9 '(coded ? 8 : 11)' '(coded ? 9 : 11)'
boz en-kisa-7 '(coded ? 8 : 11)' '(coded ? 7 : 11)'
boz kodsuz-kisa '(coded ? 8 : 11)' '8'
boz on-haneye-kadar 'digits.length === 10' 'digits.length <= 10'
boz bes-sarti-yok 'digits.length === 10 && digits.startsWith("5")' 'digits.length === 10'
boz hemen-ardindan-yok '([1-9]\d*)/' '(\d*)/'
boz son-parca '.find(part' '.reverse().find(part'
cp $K/$F $M/$F
