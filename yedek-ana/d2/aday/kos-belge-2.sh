#!/bin/bash
# 2.5.2 SON ADAY — aday-belge PDF'inin ANA OTURUM denetimi (ikinci parca). Ilk kosudaki pdf-denetle kirmizisinin nedeni okundu: aday agacindaki
# izlenmeyen docs/kilavuz PDF'i e95 zamanindan kalmisti (acc00ec2, surum 2.5.1) - ajanin isinden degil. (1) Teslim edilecek PDF (client/kilavuz, izlenen)
# docs/kilavuz'a kopyalanip pdf-denetle; (2) bagimsiz yeniden uretim: HTML + ekranlar gecici klasore kopyalanip pdf-uret, iki PDF'in pdftotext metni karsilastirilir
# (PDF HTML'in son halinden mi uretilmis - ders 42).
A=/root/destek-ortam/ana-yk/aday
K=/root/destek-ortam/ana-yedek/yedek-ana/d2/aday
T=/root/destek-ortam/ana-yk/tmp-aday
G=/root/destek-ortam/ana-yk/tmp-aday/pdf-yeniden
YK=/root/destek-ortam/yuk-kilit.sh
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 LANG=tr_TR.UTF-8 TMPDIR=$T TZ=Europe/Istanbul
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
cp "$A/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" "$A/docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" || exit 1
kos aday-yk-belge-pdf-denetle-2 node docs/kilavuz/pdf-denetle.mjs
mkdir -p "$G" || exit 1
cp -r "$A/docs/kilavuz/DestekOfis-Kullanim-Kilavuzu.html" "$A/docs/kilavuz/ortak.css" "$A/docs/kilavuz/ekran" "$A/docs/kilavuz/ornek" "$G/" || exit 1
( cd "$A" && bash "$YK" node docs/kilavuz/pdf-uret.mjs "$G" DestekOfis-Kullanim-Kilavuzu ) > "$K/belge-pdf-yeniden.txt" 2>&1
echo "pdf-uret cikis $?" >> "$K/belge-pdf-yeniden.txt"
pdftotext -layout "$A/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" "$T/teslim.txt" && pdftotext -layout "$G/DestekOfis-Kullanim-Kilavuzu.pdf" "$T/yeniden.txt" || exit 1
{ pdfinfo "$A/client/kilavuz/DestekOfis-Kullanim-Kilavuzu.pdf" | grep -i "^Pages"; pdfinfo "$G/DestekOfis-Kullanim-Kilavuzu.pdf" | grep -i "^Pages"
  if diff -q "$T/teslim.txt" "$T/yeniden.txt" >/dev/null; then echo "METIN AYNI (teslim PDF'i = HTML'in bugunku halinden yeniden uretilen)"; else echo "METIN FARKLI:"; diff "$T/teslim.txt" "$T/yeniden.txt" | head -40; fi
  grep -c "2.5.2" "$T/teslim.txt"; grep -n "Sürüm 2.5" "$T/teslim.txt" | head -3; } >> "$K/belge-pdf-yeniden.txt" 2>&1
gonder "ana: aday-belge PDF denetimi 2 - teslim PDF'i pdf-denetle + bagimsiz yeniden uretim metin karsilastirmasi"
