# gg.sh <tohum> <cari> <boy> <güncelleme günü>
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; G=$B/kurt/gecis; K=$G/v-hg$1; export HUKUK_LICENSE_URL=http://127.0.0.1:9 TZ=UTC TMPDIR=$B/kurt/gs/tmp GECIS=$4
node --no-warnings $G/gecis2.mjs uret $B/teklif-sunucu/eski $1 $2 $3 $K 2>&1 | tail -1 | cut -c1-400
GG=$(python3 -I -c "
from datetime import date,timedelta as t
d=date.fromisoformat('$4'); print(','.join((d+t(n)).isoformat() for n in (0,12,30,55,90)))")
node --no-warnings $G/gungun.mjs $K $GG $B/teklif-sunucu/eski $B/rapor4 $B/kurt/gs/agac3 > $K/gun.txt 2>&1; for a in rapor4 agac3; do python3 -I $G/ggsinif.py $K $a | cut -c1-900; done; rm -r $K/data
