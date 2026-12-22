#!/bin/bash
# e2e-dalga1.sh <etiket> <senaryo…>: birleşik ağaçta (KOK) ekran senaryoları; her biri ayrı sıra yeri ister, özet /root/destek-ortam/ana-yk/dalga1b-tmp/e2e-<etiket>.txt
et=$1; shift; KOK=${KOK:-/root/destek-ortam/ana-yk/dalga1-254}; C=/root/destek-ortam/ana-yk/dalga1b-tmp/e2e-$et; mkdir -p "$C/tmp"; cd "$KOK" || exit 1
export TMPDIR=$C/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 NODE_PATH=/home/user/ofis---y-netimi/node_modules NODE_NO_WARNINGS=1 YER_BEKLE=${YER_BEKLE:-5400}
echo "== $et · $(git log --oneline -1 | cut -c1-60) · $(date -u +%H:%M)" >> "$C.txt"
for s in "$@"; do t=$(date +%s); bash /root/destek-ortam/yuk-yer.sh timeout -k 5 ${SURE:-1500} node test/e2e/$s.mjs > "$C/$s.out" 2>&1; k=$?; echo "$(date -u +%H:%M) $s çıkış $k · $(( $(date +%s) - t )) sn · $(grep -aE 'geçti|başarısız|GEÇTİ|KALDI|kontrol|denetim' "$C/$s.out" | tail -1 | cut -c1-160)" >> "$C.txt"; done
echo "BİTTİ $(date -u +%H:%M)" >> "$C.txt"; tail -$(( $# + 2 )) "$C.txt"
