#!/bin/bash
# mutant-son.sh <atılacak kopya> <kaynak ağaç> <etiket> <mutant…> — kaynağın commit'i + farkı kopyaya konur, her mutant KARTLAR testiyle (env TESTLER) koşulur; sonda kopya temizlenir. Çıktı mutant/<etiket>.txt
A=$1; Y=$2; E=$3; shift 3; H=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2; O=$H/mutant/$E.txt; mkdir -p "$H/mutant"
export YER_BEKLE=7000 ONCELIK=${ONCELIK:-5} SURE=900 TZ=${TZ:-Europe/Istanbul} ES=1
case "$A" in /root/destek-ortam/ana-yk/ik3-kirmizi|/root/destek-ortam/ana-yk/b2-dene|/root/destek-ortam/ana-yk/b1-dene) ;; *) echo "bu ağaçta koşulmaz: $A"; exit 1;; esac
[ -z "$(git -C "$A" status --porcelain -- server test client)" ] || { echo "ağaç temiz değil: $A"; exit 1; }
git -C "$A" checkout -q --detach "$(git -C "$Y" rev-parse HEAD)" || exit 1
F=$(git -C "$Y" diff --name-only HEAD -- server test client); T=${TESTLER:-test/iki-kart-devir-254.test.mjs}
: > "$O"
for m in "$@"; do
  git -C "$A" checkout -q -- server test client || exit 1
  for f in $F; do cp "$Y/$f" "$A/$f" || exit 1; done
  [ "$m" = son ] || python3 -I "$H/mutant-son.py" "$A" "$m" || { echo "## $m UYGULANAMADI" >> "$O"; continue; }
  echo "## $m" >> "$O"; bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh "$A" "ms-$E-$m" $T 2>&1 | grep -v "Done" | cut -c1-170 >> "$O"
done
git -C "$A" checkout -q -- server test client; echo BİTTİ >> "$O"
