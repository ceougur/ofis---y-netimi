#!/bin/bash
# senaryo-210: aynı zorlama üç ağaçta, her biri iki kez (tek sıra). BEKLENEN: 2.5.2 ve aday AYNI denetimde kırmızı, beklemesi duruma bağlanmış kopya yeşil.
B=/root/destek-ortam/ana-yk; K=/root/destek-ortam/ana-yedek/yedek-ana/d3/son3/iki-kirmizi; D=$B/iki-kirmizi-kopya; T=$B/odak-tmp
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8
: > "$K/ozet-odak.txt"
for t in 1 2; do for a in "v252 $B/eski-v2.5.2" "aday $B/son3" "aday-yamali $D"; do
  set -- $a; ad=odak-$1-$t; mkdir -p "$T/$ad/ekran"
  ( cd "$2" && TMPDIR="$T/$ad" TZ=UTC EKRAN_DIR="$T/$ad/ekran" bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1500 node --import "$K/zorla-odak.mjs" test/e2e/senaryo-210.mjs ) > "$K/$ad.out" 2>&1
  echo "$(date -u +%H:%M:%S) $ad çıkış $? · ✓ $(grep -cE '^ *✓' "$K/$ad.out") ✗ $(grep -cE '^ *✗' "$K/$ad.out") · $(grep '^\[zorla\]' "$K/$ad.out") · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ozet-odak.txt"
  grep -E '^ *✗' "$K/$ad.out" | sort | uniq -c | cut -c1-330 | sed 's/^/      /' >> "$K/ozet-odak.txt"
done; done
rm -rf "$T"
cat "$K/ozet-odak.txt"
