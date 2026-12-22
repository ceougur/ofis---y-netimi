#!/bin/bash
# senaryo-is-akisi-248: zorlanmış koşuda 2.5.2 10, aday 11 kırmızı verdi (aynı ileti). Fark sürümden mi, saymanın rastlantısından mı?
# Senaryonun YALNIZ S0 + S6 adımları (test dosyası iki sürümde bayt bayt aynı), aynı zorlama (cari kaydının yanıtı 0,7 sn geç), her sürümde üç koşu.
B=/root/destek-ortam/ana-yk; K=/root/destek-ortam/ana-yedek/yedek-ana/d3/son3/iki-kirmizi; T=$B/s6-tmp
export PLAYWRIGHT_BROWSERS_PATH=/root/destek-ortam/pw-1194 HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8
A=$B/iki-kirmizi-kopya; V=$B/eski-v2.5.2; AD=zz-yalniz-s6.mjs
for d in "$A" "$V"; do
  python3 -I - "$B/son3/test/e2e/senaryo-is-akisi-248.mjs" "$d/test/e2e/$AD" <<'PY' || exit 1
import sys
s=open(sys.argv[1],encoding='utf-8').read()
a='const step = async (title, fn) => {\n'
assert s.count(a)==1
open(sys.argv[2],'w',encoding='utf-8').write(s.replace(a,a+'  if (!/^S[06] /.test(title)) return;\n'))
PY
done
cmp "$A/client/assets/hof-core.js" "$V/client/assets/hof-core.js" && echo "hof-core.js iki sürümde bayt bayt aynı"
: > "$K/ozet-s6.txt"
bir() { # $1 ad, $2 ağaç
  mkdir -p "$T/$1/ekran"
  ( cd "$2" && TMPDIR="$T/$1" TZ=UTC ZORLA=yanit EKRAN_DIR="$T/$1/ekran" bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 600 node --import "$K/zorla.mjs" "test/e2e/$AD" ) > "$K/$1.out" 2>&1
  local c=$?
  echo "$(date -u +%H:%M:%S) $1 çıkış $c · ✓ $(grep -cE '^ *✓' "$K/$1.out") ✗ $(grep -cE '^ *✗' "$K/$1.out") · cari başına soru: $(awk '/cari açıldı/{if(n!="")printf "%s ",n;n=0} /beklenmeyen soru$/{n++} END{print n}' "$K/$1.out") · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$K/ozet-s6.txt"
}
for t in 1 2 3; do bir "s6-v252-$t" "$V" & p1=$!; bir "s6-aday-$t" "$A" & p2=$!; wait $p1 $p2; done
rm -f "$A/test/e2e/$AD" "$V/test/e2e/$AD"; rm -rf "$T"
cat "$K/ozet-s6.txt"
