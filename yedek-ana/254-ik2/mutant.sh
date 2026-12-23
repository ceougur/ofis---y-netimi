#!/bin/bash
# mutant.sh <ağaç> <etiket> <mutant…> — son kodu ağaca kopyalar, her mutantı ayrı koşar (iki kalıcı test dosyası), sonunda ağacı eski hâline getirir
A=$1; E=$2; shift 2; Y=/root/destek-ortam/ana-yk/d1t2-254; H=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2; O=$H/mutant/$E.txt
S="server/lib/obligation-queue.mjs server/lib/devir/doubtful-piece.mjs server/lib/receivable-aging.mjs server/routes/accounts.mjs server/routes/invoices.mjs"; T="test/iki-kart-devir-254.test.mjs test/devir-p345e-matris-253.test.mjs"
export YER_BEKLE=7000 ONCELIK=${ONCELIK:-4} SURE=900 TZ=Europe/Istanbul ES=2
[ -z "$(git -C "$A" status --porcelain -- server test)" ] || { echo "ağaç temiz değil: $A"; exit 1; }
: > "$O"
for m in "$@"; do
  for f in $S $T; do cp "$Y/$f" "$A/$f" || exit 1; done
  python3 -I "$H/mutant.py" "$A" "$m" || { echo "$m UYGULANAMADI" >> "$O"; continue; }
  echo "## $m" >> "$O"; bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh "$A" "ikm-$m" $T 2>&1 | grep -v "Done" | cut -c1-190 >> "$O"
done
git -C "$A" checkout -q -- server test; echo BİTTİ >> "$O"
