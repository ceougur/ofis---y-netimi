#!/bin/bash
# fark251 (11.12.2026; S-KAHIN-1 = A): hedefli rastgele 2.5.1 fark testi — son aday ağacı (f7beac70c, git worktree) ↔ v2.5.1 gerçek kodu; iki TZ.
# Kullanım: bash kos-fark251.sh <ad> <tohum aralığı> [TZ listesi: UTC,IST]   örnek: bash kos-fark251.sh p0 1-2 UTC
# Test dosyası koşu süresince ağacın test/'ine kopyalanır, sonra silinir (hayalet7 düzeni). Her parça kendi kanit kaydıyla; biter bitmez ana yedek dalına.
ANA=/home/user/ofis---y-netimi
B=/root/destek-ortam/ana-yk
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/fark251
C=f7beac70c
W=$B/ud4586-yeni-$C
AD=$1; TOH=$2; TZL=${3:-UTC,IST}
[ -n "$AD" ] && [ -n "$TOH" ] || { echo "kullanım: kos-fark251.sh <ad> <tohumlar> [UTC,IST]"; exit 2; }
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 TMPDIR=$B/tmp-fark251
mkdir -p "$D/kanit" "$TMPDIR" || exit 1
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$C" ] || { echo "ağaç yanlış commit" >> "$D/ozet.txt"; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLADI $AD tohum $TOH TZ $TZL commit $C; BEKLENEN.txt zamanı $(stat -c %y "$D/BEKLENEN.txt")" >> "$D/ozet.txt"
cp "$D/fark251-ana.test.mjs" "$W/test/fark251-ana.test.mjs" || exit 1
for tzk in ${TZL//,/ }; do
  tz=$tzk; [ "$tzk" = IST ] && tz=Europe/Istanbul
  n=$AD-$tzk
  rm -f "$D/fark251-$n.jsonl"
  echo "$(date -u +%H:%M:%S) BAŞLA $n yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$D/ozet.txt"
  ( cd "$W" && TZ=$tz FARK_TOHUMLAR="$TOH" FARK_OUT="$D/fark251-$n.jsonl" KANIT_DIR="$D/kanit" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 2700 node "$ANA/tools/kanit.mjs" kos fark251-$n -- node --test --test-concurrency=1 test/fark251-ana.test.mjs ) > "$D/fark251-$n.out" 2>&1
  rc=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $n çıkış $rc — $(grep -E '^\[kanit\]' "$D/fark251-$n.out" | tail -1 | cut -c1-220)" >> "$D/ozet.txt"
  grep -E '^not ok|^# (tests|pass|fail|cancelled|skipped)' "$D/fark251-$n.out" | sed 's/^/    /' >> "$D/ozet.txt"
  grep -oE '"tohum":[0-9]+,"tz":"[^"]*","alan":[0-9]+,"fark":[0-9]+,"istisna":\{[^}]*\}' "$D/fark251-$n.out" | sed 's/^/    /' >> "$D/ozet.txt"
done
rm -f "$W/test/fark251-ana.test.mjs"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/fark251 && git commit -q -m "yedek-ana: fark251 (hedefli rastgele 2.5.1 fark testi) - ham cikti" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) >> "$D/yedek.log" 2>&1
echo "$(date -u +%H:%M:%S) $AD BİTTİ" >> "$D/ozet.txt"
tail -12 "$D/ozet.txt"
