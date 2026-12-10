#!/bin/bash
# 10.12.2026 — d82 (fazla ödenmiş taksitli fatura iadesi) s7-c'de 3 fark (SIP açık program 0 ↔ kâhin 300); KC-37 birleşiminde 34 / 34 tutuyordu, kâhin KC-38'de d82'de değişmedi
# → 7. adımın hangi birleşiminden geldiği: d82 TEK BAŞINA, ara commit'lerde (kc38-taban, KTB, KTA-2, KTA-POS, s7-a, s7-b, s7-c), UTC; mutasyonsuz. Ders 6 / 23 (ayrı kopya).
ANA=/home/user/ofis---y-netimi; B=/root/destek-ortam/ana-yk; D=/root/destek-ortam/ana-yedek/yedek-ana/d2/d82
export HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=$B/tmp-d82
mkdir -p "$TMPDIR" || exit 1
S=test/bagimsiz/cari/senaryolar/d82-c5c-fazla-odeme-taksitli-fatura-iadesi.json
for c in be4da99a3:taban 6298aec5d:ktb 5edca61e0:kta2 a2564b477:ktapos a81f6f6e9:s7a 62d6f6da1:s7b 3ce43bafa:s7c; do
  h=${c%%:*}; ad=${c##*:}; W=$B/d82-$ad
  if [ ! -d "$W" ]; then git -C "$ANA" worktree add -q --detach "$W" "$h" && ln -s "$ANA/node_modules" "$W/node_modules" || exit 1; fi
  [ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$h" ] || { echo "$ad commit tutmuyor" >> $D/ozet.txt; exit 1; }
  ( cd "$W" && TZ=UTC YUK_KILIT_BEKLE=1800 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 600 node test/bagimsiz/cari/kos.mjs "$S" --cikti "$D/cikti-$ad" --mutasyonsuz ) > "$D/kos-$ad.log" 2>&1
  r=$?
  echo "$(date -u +%H:%M:%S) $ad ($h) çıkış $r · $(grep -h 'd82-c5c.*tuttu' "$D/kos-$ad.log" | head -1) · SIP açık program $(python3 -I -c "import json,sys; print(json.load(open(sys.argv[1])).get('k1:fatura:SIP:acik','YOK'))" "$D/cikti-$ad/d82-c5c-fazla-odeme-taksitli-fatura-iadesi.program.json" 2>/dev/null)" >> $D/ozet.txt
done
