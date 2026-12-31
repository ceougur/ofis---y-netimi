#!/bin/bash
# KOMŞU TESTLER: verilen kod kökünde, listedeki test dosyaları (satır başına bir; # açıklama) ikişer ikişer, istenen saat diliminde. Yalnız kırmızı ve toplam yazılır.
# Kullanım: [PAR=1] bash komsu.sh <kod kökü> <liste dosyası> [TZ=UTC]      Ham çıktı: <not>/kabul258/komsu/<liste adı>-<TZ>/
KOK=$1; L=$2; Z=${3:-UTC}; C=/tmp/claude-0/s/464153500745/scratchpad/kabul258/komsu/$(basename "$L" .txt)-${Z//\//-}; mkdir -p "$C/tmp"; cd "$KOK" || exit 2
kos() { d=$1; o=$C/$(basename "$d").tap; HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$C/tmp TZ=$Z PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 bash /root/destek-ortam/yuk-kilit.sh timeout 1700 node --disable-warning=ExperimentalWarning --test --test-reporter=tap "$d" > "$o" 2>&1; c=$?
  n=$(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$o" | awk '{printf "%s %s  ", $2, $3}'); t=$(grep -E '^# tests ' "$o" | awk '{print $3}')
  if [ $c -eq 0 ] && [ "${t:-0}" -gt 0 ] && ! grep -qE '^# (fail|cancelled) [1-9]' "$o"; then echo "YEŞİL   $d · $n"; else echo "KIRMIZI $d · çıkış $c · $n"; grep -E '^\s*not ok' "$o" | head -5 | cut -c1-200; fi; }
export -f kos; export C Z; grep -v '^\s*#\|^\s*$' "$L" | awk '{print $1}' | xargs -P "${PAR:-2}" -I{} bash -c 'kos {}' > "$C/OZET.txt"
grep -v '^YEŞİL' "$C/OZET.txt"; echo "$(basename "$L" .txt) · $Z · dosya $(grep -cE '^(YEŞİL|KIRMIZI)' "$C/OZET.txt") · yeşil $(grep -c '^YEŞİL' "$C/OZET.txt") · kırmızı $(grep -c '^KIRMIZI' "$C/OZET.txt")"
