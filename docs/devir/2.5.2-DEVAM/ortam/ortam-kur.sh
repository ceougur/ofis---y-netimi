#!/bin/bash
# 2.5.2 — KOPMA KURTARMA (kullanıcı 05.12.2026, AYNEN: "önerini yap"): kapsayıcı DİSKİYLE birlikte yenilenince ana oturumun ortamını tek komutla kurar.
# Kullanım (depo kökünden): bash docs/devir/2.5.2-DEVAM/ortam/ortam-kur.sh      Her adım yinelenebilir (zaten kuruluysa geçer).
# Kurmadığı: 100 binlik ölçüm verisi (veri-100k.sh — uzun, yük kuralına bağlı), imza anahtarı / EDM belgeleri (kullanıcı yükler).
cd "$(git rev-parse --show-toplevel)" || exit 1
O=/root/destek-ortam; D=docs/devir/2.5.2-DEVAM/ortam
mkdir -p $O || exit 1
[ "$(git rev-parse --is-shallow-repository)" = true ] && { git fetch -q --unshallow origin || exit 1; }
git fetch -q origin '+refs/heads/claude/*:refs/remotes/origin/claude/*' || exit 1
grep -vE '^\s*(#|$)' $D/etiket-defteri.txt | while read -r t c; do git tag -f "$t" "$c" >/dev/null || echo "ETİKET KURULAMADI: $t $c"; done
echo "etiket: $(git tag -l 't252-*' | wc -l)"
[ -d node_modules ] || { npm ci --no-audit --no-fund >/dev/null 2>&1 || { echo "npm ci BAŞARISIZ"; exit 1; }; }
P=$O/pw-1194
if [ ! -e $P/chromium_headless_shell-1194/chrome-linux/headless_shell ]; then
  mkdir -p $P/chromium-1194 $P/chromium_headless_shell-1194/chrome-linux || exit 1
  ln -sfn /opt/pw-browsers/chromium-1243/chrome-linux64 $P/chromium-1194/chrome-linux || exit 1
  ln -sfn /opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell $P/chromium_headless_shell-1194/chrome-linux/headless_shell || exit 1
  for d in chromium-1194 chromium_headless_shell-1194; do touch $P/$d/INSTALLATION_COMPLETE $P/$d/DEPENDENCIES_VALIDATED; done
fi
cp $D/yuk-kilit.sh $O/yuk-kilit.sh && cp $D/yuk-yer.sh $O/yuk-yer.sh || exit 1
[ -e $O/olcum.lock ] || touch $O/olcum.lock; [ -e $O/tam-npm-test.lock ] || touch $O/tam-npm-test.lock
PLAYWRIGHT_BROWSERS_PATH=$P node -e "const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();console.log('tarayıcı açıldı',b.version());await b.close()})().catch(e=>{console.error('TARAYICI AÇILMADI',e.message.slice(0,200));process.exit(1)})" || exit 1
bash $O/yuk-kilit.sh echo "yük sarıcısı çalıştı"
echo "ORTAM HAZIR: $O · $(nproc) çekirdek · yük $(cut -d' ' -f1 /proc/loadavg) · bellek boş $(free -g | awk 'NR==2{print $7}') GB · disk boş $(df -h / | awk 'NR==2{print $4}')"
