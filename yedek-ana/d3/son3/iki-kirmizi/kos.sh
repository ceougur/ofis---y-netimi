#!/bin/bash
# İki ekran senaryosunun kırmızısı: bilerek kurulan ön koşulla 2.5.2'nin GERÇEK kodunda ve son adayda; sonra düzeltilmiş bekleme aynı ön koşulla.
K=/root/destek-ortam/ana-yedek/yedek-ana/d3/son3/iki-kirmizi; B=/root/destek-ortam/ana-yk; ANA=/home/user/ofis---y-netimi
D=$B/iki-kirmizi-kopya; T=$B/iki-kirmizi-tmp; mkdir -p "$T" "$K/kanit" || exit 1
if [ ! -d "$D" ]; then mkdir -p "$D" && git -C "$ANA" archive 1b62dd023 | tar -x -C "$D" && ln -s "$ANA/node_modules" "$D/node_modules" && python3 -I "$K/yama.py" "$D" || exit 1; fi
export HUKUK_LICENSE_URL=http://127.0.0.1:9 PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194
bir() { # $1 ad, $2 ağaç, $3 kip, $4 senaryo
  mkdir -p "$T/$1/ekran"
  ( cd "$2" && TMPDIR="$T/$1" TZ=UTC ZORLA=$3 EKRAN_DIR="$T/$1/ekran" bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1500 node --import "$K/zorla.mjs" "test/e2e/$4.mjs" ) > "$K/$1.out" 2>&1
  echo "$(date -u +%H:%M:%S) $1 çıkış $? · ✓ $(grep -cE '^ *✓' "$K/$1.out") ✗ $(grep -cE '^ *✗' "$K/$1.out") · $(grep '^\[zorla\]' "$K/$1.out") · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ozet.txt"
  grep -E '^ *✗' "$K/$1.out" | sort | uniq -c | cut -c1-330 | sed 's/^/      /' >> "$K/ozet.txt"
}
: > "$K/ozet.txt"
# Tek sıra: aynı anda ekran kapısının kalan senaryoları koşuyor (yük).
bir z210-v252 $B/eski-v2.5.2 gecis senaryo-210
bir z210-aday $B/son3 gecis senaryo-210
bir z210-aday-yamali $D gecis senaryo-210
bir z248-v252 $B/eski-v2.5.2 yanit senaryo-is-akisi-248
bir z248-aday $B/son3 yanit senaryo-is-akisi-248
bir z248-aday-yamali $D yanit senaryo-is-akisi-248
rm -rf "$T"
cat "$K/ozet.txt"
