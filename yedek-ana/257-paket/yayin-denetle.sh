#!/bin/bash
# Kullanıcı "yayımladım" deyince: (1) yayının kaydı, etiketi ve hedef commit'i; (2) beş dosya yayından indirilir, teslim edilenle bayt bayt karşılaştırılır;
# (3) eski sürümlerin GERÇEK güncelleyicisi canlı yayına karşı 'available' der, indirir, özeti doğrular (hem API hem yedek yol). Yalnız okur; GitHub'a bir şey yazmaz.
# Kullanım: yayin-denetle.sh <sürüm> <beklenen commit> <teslim klasörü (5 dosya)> <çıktı klasörü> <kod kökü=sürüm> [...]
set -u
S=$1; C=$2; T=$3; O=$4; shift 4; H=$(cd "$(dirname "$0")" && pwd); R=repos/ceougur/ofis---y-netimi; mkdir -p "$O/indir" || exit 1; kotu=0
gh api "$R/releases/tags/v$S" > "$O/yayin.json" || { echo "YAYIN YOK: v$S"; exit 1; }
jq -r '"yayın: \(.name) · etiket \(.tag_name) · taslak \(.draft) · ön sürüm \(.prerelease) · \(.published_at) · dosya \(.assets|length)"' "$O/yayin.json"
jq -r '.assets[]|"  \(.name)\t\(.size)\t\(.state)"' "$O/yayin.json"
son=$(gh api "$R/releases/latest" --jq .tag_name); [ "$son" = "v$S" ] && echo "en son yayın: $son" || { echo "KÖTÜ: en son yayın $son"; kotu=1; }
et=$(gh api "$R/commits/v$S" --jq .sha); [ "${et:0:${#C}}" = "$C" ] && echo "etiket commit'i: $et" || { echo "KÖTÜ: etiket $et, beklenen $C"; kotu=1; }
for f in "destekofis-guncelleme-$S.zip" destekofis-guncelleme.json DestekOfis-Kullanim-Kilavuzu.pdf DestekOfis-Kurulum.exe DestekOfis-Kurulum.exe.sha256; do
  ( u=$(jq -r --arg f "$f" '.assets[]|select(.name==$f)|.browser_download_url' "$O/yayin.json"); [ -n "$u" ] || { echo "KÖTÜ: $f yayında yok"; exit 1; }
    curl -fsSL --retry 3 -o "$O/indir/$f" "$u" || { echo "KÖTÜ: $f inmedi"; exit 1; }
    if cmp -s "$O/indir/$f" "$T/$f"; then echo "AYNI  $f $(stat -c %s "$O/indir/$f") $(sha256sum "$O/indir/$f" | cut -c1-16)"; else echo "KÖTÜ: $f teslim edilenle AYNI DEĞİL"; exit 1; fi ) & isler+=($!)
done
for p in "${isler[@]}"; do wait "$p" || kotu=1; done
( cd "$O/indir" && sha256sum -c DestekOfis-Kurulum.exe.sha256 ) || kotu=1
isler=(); for h in "$@"; do node "$H/canli.mjs" "$O" "$S" "$h" & isler+=($!); done; for p in "${isler[@]}"; do wait "$p" || kotu=1; done
[ $kotu = 0 ] && echo "CANLI DENETİM: YEŞİL" || echo "CANLI DENETİM: KIRMIZI"; exit $kotu
