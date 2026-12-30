#!/bin/bash
# İmzalı güncelleme paketi + denetimler. YALNIZ birleştirme koşulu sağlanınca (CI yeşil). Kullanım: paketle.sh <commit> <anahtar yolu>
C=$1; ANAHTAR=$2; ANA=/home/user/ofis---y-netimi; D=/root/destek-ortam/ana-yk/imzali-257; P=/root/destek-ortam/ana-yedek/yedek-ana/257-paket
[ -n "$C" ] && [ -s "$ANAHTAR" ] || { echo "commit / anahtar yolu eksik"; exit 2; }
[ -d "$D" ] || git -C "$ANA" worktree add -q --detach "$D" "$C" || exit 1
# Ana ağaç 24.12'den beri docs/kanit'siz (seyrek); yeni ağaç bunu devralır. Paket TAM ağaçtan üretilir.
git -C "$D" sparse-checkout disable 2>/dev/null; [ -d "$D/docs/kanit" ] || { echo "ağaç tam değil"; exit 1; }
[ "$(git -C "$D" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$C")" ] && [ -z "$(git -C "$D" status --porcelain)" ] || { echo "kopya temiz değil ya da başka commit'te"; exit 1; }
( cd "$D" && node tools/release.mjs --anahtar "$ANAHTAR" ) || exit 1
S=$(node -p "require('$D/package.json').version"); G="$D/dist/guncelleme"
[ -z "$(git -C "$D" status --porcelain)" ] || { echo "üretimden sonra ağaç kirlendi"; exit 1; }
node "$P/icerik-denetle.mjs" "$D" "$G" "$S" || exit 1
# Eski sürümlerin GERÇEK güncelleyicisi (git archive; yalnız server/ gerekir)
H=(); for v in 2.5.6 2.5.5 2.5.4 2.5.3 2.5.2; do k=/root/destek-ortam/ana-yk/guncel-v$v; [ -d "$k/server" ] || { mkdir -p "$k" && git -C "$ANA" archive "v$v" server package.json | tar -x -C "$k" || exit 1; }; H+=("$k=$v"); done
node "$P/sahte-yayin.mjs" "$G" "$S" "${H[@]}" || exit 1
( cd "$G" && sha256sum -c SHA256SUMS ) || exit 1
ls -la "$G"
