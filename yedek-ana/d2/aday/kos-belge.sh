#!/bin/bash
# 2.5.2 SON ADAY — aday-belge ajaninin ciktisinin ANA OTURUM yeniden kosusu (ajan raporu kanit degil - ders 16):
# aday = e95bcc03a + aday-belge (ff 2642f0789). Ajanin 15 dosyalik dar testi + kilavuz metni + PDF denetimi, TZ=Europe/Istanbul (ajan UTC kostu).
A=/root/destek-ortam/ana-yk/aday
K=/root/destek-ortam/ana-yedek/yedek-ana/d2/aday
T=/root/destek-ortam/ana-yk/tmp-aday
YK=/root/destek-ortam/yuk-kilit.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 TMPDIR=$T TZ=Europe/Istanbul
mkdir -p "$K/kanit" "$T" || exit 1
[ "$(cd "$A" && git rev-parse --short=9 HEAD)" = "2642f0789" ] || { echo "aday HEAD 2642f0789 degil" >> "$K/cikis.txt"; exit 1; }
gonder() {
  cd /root/destek-ortam/ana-yedek || return 1
  flock -w 300 /root/destek-ortam/yedek-git.lock bash -c "git add yedek-ana/d2/aday && git commit -q -m \"$1\" -m \"Co-Authored-By: Claude <noreply@anthropic.com>\" -m \"Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og\" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep \$((2**i)); done"
}
kos() {
  local AD=$1; shift
  ( cd "$A" && KANIT_DIR="$K/kanit" bash "$YK" node tools/kanit.mjs kos "$AD" --sure 30 -- "$@" > "$K/kanit/$AD.ekran.txt" 2>&1 )
  echo "$(date -u +%H:%M:%S) $AD TZ=${TZ:-yok} cikis $?" >> "$K/cikis.txt"
}
kos aday-yk-belge-dar node --test test/banka-220-kredi-karti-metin.test.mjs test/banka-bakiye-ileri-tarihli.test.mjs test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs test/disa-aktarim-dugmeleri.test.mjs test/gorunen-adres-247.test.mjs test/kanit-araci.test.mjs test/kilavuz-metin-denetle.test.mjs test/kilavuz-pdf-surum.test.mjs test/kilavuz-surum.test.mjs test/mobil-karekod-248.test.mjs test/updater.test.mjs test/yazim-duzeni.test.mjs test/static.test.mjs test/ci-kapi-listesi.test.mjs test/platform-tasinabilirlik.test.mjs test/lisans-servisi-izolasyonu.test.mjs
kos aday-yk-belge-kilavuz-metin npm run test:kilavuz-metin
kos aday-yk-belge-pdf-denetle node docs/kilavuz/pdf-denetle.mjs
( cd "$A" && sha256sum client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf && git diff --quiet HEAD -- client/kilavuz docs/kilavuz package.json package-lock.json CHANGELOG.md docs/2.5.2-DEGISIKLIKLER.md && echo "agac temiz (kos sonrasi izlenen dosya degismedi)" ) > "$K/belge-pdf-sha.txt" 2>&1
gonder "ana: aday-belge yeniden kosusu (TZ Istanbul) - dar test, kilavuz metni, PDF denetimi"
