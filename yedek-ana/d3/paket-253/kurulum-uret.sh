#!/bin/bash
# 2.5.3 kurulum dosyası: PR'ın birleştirilecek başından TEMİZ kopya (git worktree; ana ağaç ve dist/ karışmaz) → Wine + Inno Setup.
# Kullanım: kurulum-uret.sh <commit>. HIZ ÖLÇÜMÜ SÜRERKEN ÇALIŞTIRILMAZ (yük).
C=$1; ANA=/home/user/ofis---y-netimi; D=/root/destek-ortam/ana-yk/paket-253
[ -n "$C" ] || { echo "commit verilmedi"; exit 2; }
flock -n -s /root/destek-ortam/olcum.lock true || { echo "ölçüm sürüyor — paket üretilmez"; exit 3; }
[ -d "$D" ] || git -C "$ANA" worktree add -q --detach "$D" "$C" || exit 1
[ "$(git -C "$D" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$C")" ] || { echo "kopya başka commit'te"; exit 1; }
[ -e "$D/node_modules" ] || ln -s "$ANA/node_modules" "$D/node_modules"
mkdir -p "$D/build/cache" /run/user/0 && chmod 700 /run/user/0
[ -d "$ANA/build/cache" ] && cp -rn "$ANA"/build/cache/. "$D/build/cache/"
( cd "$D" && WINEPREFIX=/root/.wine-iscc npm run build:windows ) || exit 1
S=$(node -p "require('$D/package.json').version"); K="$D/dist/DestekOfis-Kurulum-$S.exe"
[ -s "$K" ] || { echo "kurulum dosyası yok"; exit 1; }
mkdir -p "$D/teslim" && cp "$K" "$D/teslim/DestekOfis-Kurulum.exe" && ( cd "$D/teslim" && sha256sum DestekOfis-Kurulum.exe > DestekOfis-Kurulum.exe.sha256 && cat DestekOfis-Kurulum.exe.sha256 ) || exit 1
# Simge ve sürüm bilgisi (windres yoksa başlatıcı simgesiz derleniyordu — 2.0.19)
x86_64-w64-mingw32-objdump -h "$D/build/windows/stage/launcher/DestekOfis.exe" 2>/dev/null | grep -q '\.rsrc' && echo "başlatıcıda simge / sürüm bölümü var" || { echo "BAŞLATICI SİMGESİZ"; exit 1; }
cmp "$D/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" "$ANA/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" && cp "$D/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" "$D/teslim/" || exit 1
python3 -I /root/destek-ortam/ana-yedek/yedek-ana/d3/paket-253/parcala.py "$D/teslim/DestekOfis-Kurulum.exe" "$S" "$D/teslim/parcali" kurulum || exit 1
ls -la "$D/teslim" "$D/teslim/parcali"
