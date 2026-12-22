#!/bin/bash
# waresim-mutant.sh <mutant…> — "Seçilenleri WhatsApp'tan Paylaş" paketinin ekran mutantları (waresim ajanının mutant.py'si), birleşik ağacın kendi kopyasında; özet dalga1b-tmp/waresim-mutant.txt
M=/home/user/ofis---y-netimi; W=/root/destek-ortam/ana-yk/dalga1-mut; T=/root/destek-ortam/ana-yk/dalga1b-tmp; REF=${REF:-ab68930ec}; OZ=$T/waresim-mutant.txt
export HUKUK_LICENSE_URL=http://127.0.0.1:9 NODE_NO_WARNINGS=1 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 YER_BEKLE=5400
[ -d $W ] || { git -C $M worktree add -q --no-checkout --detach $W $REF && git -C $W sparse-checkout set --no-cone '/*' '!/docs/kanit/' && git -C $W checkout -q && ln -s $M/node_modules $W/node_modules || exit 1; }
git -C $M show origin/claude/ajan-254-waresim:docs/kanit/2026-12-22/waresim-araclar/mutant.py > $T/waresim-mutant.py || exit 1
cd $W || exit 1; git checkout -q -- client server; git checkout -q --detach $REF || exit 1
echo "== $(git log -1 --format='%h %s' | cut -c1-80) · $(date -u +%H:%M)" >> $OZ
for m in "$@"; do
  python3 -I $T/waresim-mutant.py $m || { echo "$m UYGULANAMADI" >> $OZ; continue; }
  mkdir -p $T/wm-$m; s=$(date +%s)
  TMPDIR=$T/wm-$m bash /root/destek-ortam/yuk-yer.sh timeout -k 5 420 node test/e2e/senaryo-wa-resim-254.mjs > $T/wm-$m.txt 2>&1; k=$?
  echo "$(date -u +%H:%M) $m çıkış $k · $(($(date +%s)-s)) sn · $(grep -aE '✗|BAŞARISIZ|başarısız|Error' $T/wm-$m.txt | head -2 | tr '\n' ' ' | cut -c1-260)" >> $OZ
  git checkout -q -- client server; rm -rf $T/wm-$m
done
echo BİTTİ >> $OZ; tail -8 $OZ
