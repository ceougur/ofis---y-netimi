# kos.sh <tohum> <cari> <boy> [etiket]   — 2.5.7 ile üret, yeni sürümle aç, baştan yeni sürümle yap, karşılaştır
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; G=$B/kurt/gecis; K=$G/v-${4:-d}$1; YENI=${YENI:-$B/rapor4}
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=${TZ:-UTC} TMPDIR=$B/kurt/gs/tmp
node --no-warnings $G/gecis.mjs uret $B/teklif-sunucu/eski $1 $2 $3 $K 2>&1 | tail -3 | cut -c1-500
node --no-warnings $G/gecis.mjs devam $YENI $K 2>&1 | tail -3 | cut -c1-500
node --no-warnings $G/gecis.mjs tekrar $YENI $K 2>&1 | tail -3 | cut -c1-500
