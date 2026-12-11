#!/bin/bash
# hayalet8 (11.12.2026): fark251 p1 sınıflarının (A / B / C) hedefli yeniden üretimi — son aday (f7beac70c ağacı) ↔ v2.5.1 gerçek kodu; iki TZ. Düzen hayalet7'den.
ANA=/home/user/ofis---y-netimi
B=/root/destek-ortam/ana-yk
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/fark251/hayalet8
C=f7beac70c
W=$B/ud4586-yeni-$C
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 TMPDIR=$B/tmp-hayalet8
mkdir -p "$D/kanit" "$TMPDIR" || exit 1
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$C" ] || { echo "ağaç yanlış commit" >> "$D/ozet.txt"; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLADI commit $C" >> "$D/ozet.txt"
cp "$D/hayalet8-ana.test.mjs" "$W/test/hayalet8-ana.test.mjs" || exit 1
for tz in ${HTZ:-UTC Europe/Istanbul}; do
  n=${tz/Europe\/Istanbul/IST}
  rm -f "$D/hayalet8-$n.jsonl"
  ( cd "$W" && TZ=$tz HAYALET_OUT="$D/hayalet8-$n.jsonl" KANIT_DIR="$D/kanit" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1200 node "$ANA/tools/kanit.mjs" kos hayalet8-$n -- node --test --test-concurrency=1 test/hayalet8-ana.test.mjs ) > "$D/hayalet8-$n.out" 2>&1
  echo "$(date -u +%H:%M:%S) BİTTİ $n çıkış $? — $(grep -E '^\[kanit\]' "$D/hayalet8-$n.out" | tail -1 | cut -c1-200)" >> "$D/ozet.txt"
done
rm -f "$W/test/hayalet8-ana.test.mjs"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/fark251 && git commit -q -m "yedek-ana: fark251 p1 + hayalet8 (A / B / C siniflari yeniden uretimi) - ham cikti" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) >> "$D/yedek.log" 2>&1
cat "$D/ozet.txt"
