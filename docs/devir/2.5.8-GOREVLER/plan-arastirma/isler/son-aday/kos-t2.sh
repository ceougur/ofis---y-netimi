S=/tmp/claude-0/s/464153500745/scratchpad/plan258/isler/son-aday; cd $S/kopya || exit 1
export TMPDIR=$S/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 TZ=UTC NODE_NO_WARNINGS=1
for v in "$@"; do b=$(date +%s); ESKI=$S/eski$v CIKTI=$S/out/t2-$v.json timeout ${SN:-600} node test/e2e/senaryo-d5t2-devirsiz.mjs > $S/out/t2-$v.out 2>&1; echo "$v çıkış $? · $(( $(date +%s)-b )) sn · $(tail -1 $S/out/t2-$v.out)"; done
