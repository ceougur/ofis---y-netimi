#!/bin/bash
# 2.5.3 SON ADAY — aday-belge ajanının işinin ANA OTURUM denetimi (ders 16; 2.5.2 BM-ADAY-BELGE-YK düzeni). Ağaç A = ana-yk/aday253 = e36fee169 (yedek dalı claude/ajan-253-aday-belge).
# ÖNCEDEN YAZILAN BEKLENEN (ajan raporu): (1) dar 12 dosya 129 / 129, çıkış 0 — UTC ve İstanbul; (2) kılavuz metni 1052 / 1052; (3) teslim PDF'i (client/kilavuz, izlenen) docs/kilavuz'a
# kopyalanıp pdf-denetle 39 / 39 (ajan bunu PDF commit'inden ÖNCEKİ commit'te koştu — burada teslim edilen PDF'le); (4) bağımsız yeniden üretim: HTML + ekranlar geçici klasöre, pdf-uret,
# iki PDF'in pdftotext metni AYNI, sayfa 52 / 52, kapakta 'Sürüm 2.5.3'; (5) package.json / package-lock kök sürüm 2.5.3; (6) ağaç koşudan sonra temiz (yalnız kopyalanan izlenmeyen PDF).
A=/root/destek-ortam/ana-yk/aday253
K=/root/destek-ortam/ana-yedek/yedek-ana/d3/aday-belge-yk
T=/root/destek-ortam/ana-yk/tmp-aday253
G=$T/pdf-yeniden
YK=/root/destek-ortam/yuk-kilit.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 TMPDIR=$T
mkdir -p "$K/kanit" "$T" || exit 1
[ "$(git -C "$A" rev-parse --short=9 HEAD)" = "e36fee169" ] || { echo "aday HEAD e36fee169 değil" >> "$K/cikis.txt"; exit 1; }
gonder() {
  cd /root/destek-ortam/ana-yedek || return 1
  flock -w 300 /root/destek-ortam/yedek-git.lock bash -c "git add yedek-ana/d3/aday-belge-yk && git commit -q -m \"$1\" -m \"Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og\" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-253-ana && break; sleep \$((2**i)); done"
}
kos() {
  local AD=$1 TZV=$2; shift 2
  ( cd "$A" && TZ=$TZV KANIT_DIR="$K/kanit" bash "$YK" node tools/kanit.mjs kos "$AD" --sure 30 -- "$@" > "$K/kanit/$AD.ekran.txt" 2>&1 )
  echo "$(date -u +%H:%M:%S) $AD TZ=$TZV çıkış $? — $(grep -E '^\[kanit\]' "$K/kanit/$AD.ekran.txt" | tail -1 | cut -c1-200)" >> "$K/cikis.txt"
}
python3 -I -c "import json,sys; a=json.load(open(sys.argv[1])); b=json.load(open(sys.argv[2])); print('sürüm', a['version'], b['version'], b['packages']['']['version'])" "$A/package.json" "$A/package-lock.json" >> "$K/cikis.txt"
DAR="test/banka-220-kredi-karti-metin.test.mjs test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs test/gorunen-adres-247.test.mjs test/kanit-araci.test.mjs test/kilavuz-pdf-surum.test.mjs test/kilavuz-surum.test.mjs test/mobil-karekod-248.test.mjs test/updater.test.mjs test/yazim-duzeni.test.mjs test/static.test.mjs test/ci-kapi-listesi.test.mjs test/platform-tasinabilirlik.test.mjs"
kos yk-dar-UTC UTC node --test --disable-warning=ExperimentalWarning $DAR
kos yk-dar-IST Europe/Istanbul node --test --disable-warning=ExperimentalWarning $DAR
kos yk-kilavuz-metin UTC npm run test:kilavuz-metin
cp "$A/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" "$A/docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" || exit 1
kos yk-pdf-denetle UTC node docs/kilavuz/pdf-denetle.mjs
rm -rf "$G"; mkdir -p "$G" || exit 1
cp -r "$A/docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html" "$A/docs/kilavuz/ortak.css" "$A/docs/kilavuz/ekran" "$A/docs/kilavuz/ornek" "$G/" || exit 1
( cd "$A" && bash "$YK" node docs/kilavuz/pdf-uret.mjs "$G" DestekOfis-Kullanim-Kilavuzu ) > "$K/pdf-yeniden.txt" 2>&1
echo "pdf-uret çıkış $?" >> "$K/pdf-yeniden.txt"
pdftotext -layout "$A/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" "$T/teslim.txt" && pdftotext -layout "$G/DestekOfis-Kullanim-Kilavuzu.pdf" "$T/yeniden.txt" || exit 1
{ pdfinfo "$A/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" | grep -i "^Pages"; pdfinfo "$G/DestekOfis-Kullanim-Kilavuzu.pdf" | grep -i "^Pages"
  if diff -q "$T/teslim.txt" "$T/yeniden.txt" >/dev/null; then echo "METİN AYNI (teslim PDF'i = HTML'in bugünkü hâlinden yeniden üretilen)"; else echo "METİN FARKLI:"; diff "$T/teslim.txt" "$T/yeniden.txt" | head -40; fi
  sha256sum "$A/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf"; grep -n "Sürüm 2.5" "$T/teslim.txt" | head -3; grep -c "2\.5\.2" "$T/teslim.txt"; } >> "$K/pdf-yeniden.txt" 2>&1
echo "ağaç sonra: $(git -C "$A" status --porcelain | grep -v node_modules | tr '\n' ' ')" >> "$K/cikis.txt"
gonder "ana: 2.5.3 aday-belge denetimi (e36fee169) — dar iki TZ, kılavuz metni, pdf-denetle, PDF yeniden üretim"
