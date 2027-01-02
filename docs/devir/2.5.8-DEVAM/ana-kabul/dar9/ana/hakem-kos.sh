# hakem-kos.sh <ağaç> <dizi.json> <etiket>: gider-hakem-255 sınamasını verilen dizilerle, sınama dosyasının geçici kopyasıyla koşar
B=/tmp/claude-0/s/464153500745/scratchpad/kabul258; G=$B/kurt/gs; A=$1; T=$A/test/gecici-hakem-$3.test.mjs; cd $A || exit 1
sed "s#new URL(\"./fixtures/gider-hakem-255.json\", import.meta.url)#\"$2\"#" $B/birlesim3/test/gider-hakem-255.test.mjs > $T
timeout ${SURE:-900} bash $B/kurt/tek-test.sh $A UTC "." $T > $G/hk-$3.tap; rm $T
echo "== $3"; grep "ok [0-9]\|^# fail" $G/hk-$3.tap | cut -c1-120; grep -c "| model" $G/hk-$3.tap
