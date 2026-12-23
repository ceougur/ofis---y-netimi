#!/bin/bash
# mutant-uc.sh <ağaç> <etiket> <mutant…|eski> — son kodu (d1t2-254) atılacak kopyaya koyar, her mutantı ilgili kalıcı testle koşar; 'eski': yalnız yeni testler kopyalanır (eski kod kırmızısı); sonda kopya eski hâline döner
A=$1; E=$2; shift 2; Y=/root/destek-ortam/ana-yk/d1t2-254; H=/root/destek-ortam/254-hazirlik/dalga2/ikikart/dk2; O=$H/mutant/$E.txt
S="server/lib/obligation-queue.mjs server/lib/devir/open-items.mjs server/routes/accounts.mjs server/routes/cheques.mjs"; K=test/iki-kart-devir-254.test.mjs; D=test/d2-yenile-iadeli-fatura-254.test.mjs
export YER_BEKLE=7000 ONCELIK=${ONCELIK:-4} SURE=900 TZ=${TZ:-Europe/Istanbul} ES=2
case "$A" in /root/destek-ortam/ana-yk/ik3-kirmizi|/root/destek-ortam/ana-yk/b2-dene) ;; *) echo "bu ağaçta koşulmaz: $A"; exit 1;; esac
[ -z "$(git -C "$A" status --porcelain -- server test)" ] || { echo "ağaç temiz değil: $A"; exit 1; }
: > "$O"
for m in "$@"; do
  git -C "$A" checkout -q -- server test || exit 1
  cp "$Y/$K" "$Y/$D" "$A/test/" || exit 1; T="$K $D"
  if [ "$m" != eski ]; then
    for f in $S; do cp "$Y/$f" "$A/$f" || exit 1; done
    [ "$m" = son ] || python3 -I "$H/mutant-uc.py" "$A" "$m" || { echo "$m UYGULANAMADI" >> "$O"; continue; }
    case "$m" in son) ;; neden*|kalem*|yil*|evrakta*|harekette*) T=$D;; *) T=$K;; esac
  fi
  echo "## $m" >> "$O"; bash /root/destek-ortam/ana-yk/ek-tmp/kos.sh "$A" "uc-$m" $T 2>&1 | grep -v "Done" | cut -c1-190 >> "$O"
done
git -C "$A" checkout -q -- server test; echo BİTTİ >> "$O"; cut -c1-150 "$O" | head -80
