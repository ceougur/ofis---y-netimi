#!/bin/bash
# 2.5.2 SON ADAY — BIRLESIM DAR TESTI (ders 42, 49, 58): aday = calisma dali + t252-son-mm1 (merge --no-ff) + CI listesi + kilavuz maddesi (+ PDF).
# Kullanim: bash kos-dar.sh <parca>   parca: pdf | tara     (tam kapi DEGIL - o dar kontrol temiz cikinca BIR KEZ)
A=/root/destek-ortam/ana-yk/aday
K=/root/destek-ortam/ana-yedek/yedek-ana/d2/aday
T=/root/destek-ortam/ana-yk/tmp-aday
YK=/root/destek-ortam/yuk-kilit.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 TMPDIR=$T
mkdir -p "$K/kanit" "$T" || exit 1
gonder() {
  cd /root/destek-ortam/ana-yedek || return 1
  flock -w 300 /root/destek-ortam/yedek-git.lock bash -c "git add yedek-ana/d2/aday && git commit -q -m \"$1\" -m \"Co-Authored-By: Claude <noreply@anthropic.com>\" -m \"Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og\" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep \$((2**i)); done"
}
kos() {
  local AD=$1; shift
  ( cd "$A" && KANIT_DIR="$K/kanit" bash "$YK" node tools/kanit.mjs kos "$AD" --sure 30 -- "$@" > "$K/kanit/$AD.ekran.txt" 2>&1 )
  echo "$(date -u +%H:%M:%S) $AD TZ=${TZ:-yok} cikis $?" >> "$K/cikis.txt"
}
case "$1" in
pdf)
  ( cd "$A" && node docs/kilavuz/pdf-uret.mjs docs/kilavuz DestekOfis-Kullanim-Kilavuzu && cp docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf client/kilavuz/ ) > "$K/pdf-uret.txt" 2>&1 || { echo "pdf-uret BASARISIZ" >> "$K/cikis.txt"; gonder "ana: aday pdf-uret basarisiz"; exit 1; }
  sha256sum "$A/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" >> "$K/pdf-uret.txt"
  kos aday-kilavuz-pdf-denetle node docs/kilavuz/pdf-denetle.mjs
  gonder "ana: son aday birlesim dar testi - kilavuz PDF"
  ;;
tara)
  kos aday-kaynak-tarayicilar node --test test/lisans-servisi-izolasyonu.test.mjs test/platform-tasinabilirlik.test.mjs test/yazim-duzeni.test.mjs test/ci-kapi-listesi.test.mjs test/kanit-araci.test.mjs
  kos aday-kilavuz-metin npm run test:kilavuz-metin
  gonder "ana: son aday birlesim dar testi - kaynak tarayicilar + kilavuz metni"
  ;;
*) echo "parca: pdf | tara"; exit 2 ;;
esac
