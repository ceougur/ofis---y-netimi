#!/bin/bash
# 2.5.2 UD4586 düzeltmesi — ana oturum yeniden koşusu: UD #4586'nın kırmızı altı tohumu YAMASIZ (tolerans YOK), düzeltme commit'inin ayrı kopyasında.
# Kullanım: kos-tohum.sh <kopya klasörü> <çıktı klasörü> <tohum>...   (TZ=UTC — UD ile aynı; 5.000 işlem; her işlemde doğrulama)
W=$1; O=$2; shift 2
[ -d "$W/server" ] || { echo "kopya yok: $W"; exit 1; }
mkdir -p "$O" || exit 1
for t in "$@"; do
  echo "$(date -u +%H:%M:%S) BAŞLA tohum $t commit $(git -C "$W" rev-parse --short=9 HEAD) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$O/ozet.txt"
  ( cd "$W" && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/root/destek-ortam/ana-yk/tmp-ud4586 YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 3300 node --disable-warning=ExperimentalWarning test/mutabakat/kos.mjs --islem 5000 --tohum "$t" --tohumlar 1 ) > "$O/t$t.out" 2>&1
  r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ tohum $t çıkış $r; $(grep -E '^Tohum ' "$O/t$t.out" | tail -1); son: $(tail -1 "$O/t$t.out" | cut -c1-200)" >> "$O/ozet.txt"
done
