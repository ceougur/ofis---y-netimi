#!/bin/bash
# UD4586 gizli bulgu taraması — yerel KEŞİF (depoya girmez, kanıt değil). Kullanım: kos-tol.sh <tohum>...
W=/root/destek-ortam/ana-yk/ud-tol
O=/root/destek-ortam/ana-yk/ud4586-tol
for t in "$@"; do
  echo "$(date -u +%H:%M:%S) BAŞLA tohum $t yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ozet.txt"
  ( cd "$W" && TZ=UTC UD_TOL=1 HUKUK_LICENSE_URL=http://127.0.0.1:9 YUK_KILIT_BEKLE=600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 3000 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --islem 5000 --tohum "$t" --tohumlar 1 ) > "$O/t$t.out" 2>&1
  r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ tohum $t çıkış $r; tolerans $(grep -c '^UDTOL' "$O/t$t.out"); $(grep -E '^Tohum ' "$O/t$t.out" | tail -1)" >> "$O/ozet.txt"
done
