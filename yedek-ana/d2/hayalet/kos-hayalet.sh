#!/bin/bash
# 2.5.2 UD4586 — ANA OTURUM: kilit kaldırma / geri alma hayaleti yeniden üretimi (ud4586c raporu 'KULLANICIYA SORULMALI 1'; ders 6, 16; 11.12.2026).
# Üç kod tek süreçte (surumler.mjs bootVersion): yeni = e8f58a955 (ağacın kendi kodu), taban = t252-ud4586-taban, v2.5.1 (etiket). İki TZ. Kırmızı / yeşil yok: hücreler SAYI yazar (JSON satırları).
ANA=/home/user/ofis---y-netimi
B=/root/destek-ortam/ana-yk
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/hayalet
SP=/tmp/claude-0/s/464153500745/scratchpad/hayalet
W=$B/hayalet-e8f58a955
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 TMPDIR=$B/tmp-hayalet
mkdir -p "$D/kanit" "$TMPDIR" || exit 1
[ -d "$W" ] || git -C "$ANA" worktree add --detach "$W" e8f58a955 >/dev/null 2>&1 || exit 1
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = e8f58a955 ] || { echo "ağaç yanlış commit" >> "$D/ozet.txt"; exit 1; }
[ -e "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
cp "$SP/hayalet-ana.test.mjs" "$W/test/hayalet-ana.test.mjs" || exit 1
for tz in UTC Europe/Istanbul; do
  n=${tz/Europe\/Istanbul/IST}
  rm -f "$D/hayalet-$n.jsonl"
  echo "$(date -u +%H:%M:%S) BAŞLA $n yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$D/ozet.txt"
  ( cd "$W" && TZ=$tz HAYALET_OUT="$D/hayalet-$n.jsonl" KANIT_DIR="$D/kanit" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1800 node "$ANA/tools/kanit.mjs" kos hayalet-$n -- node --test --test-concurrency=1 test/hayalet-ana.test.mjs ) > "$D/hayalet-$n.out" 2>&1
  rc=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $n çıkış $rc — $(grep -E '^\[kanit\]' "$D/hayalet-$n.out" | tail -1 | cut -c1-220)" >> "$D/ozet.txt"
  grep -E '^not ok|^# (tests|pass|fail|cancelled|skipped)' "$D/hayalet-$n.out" | sed 's/^/    /' >> "$D/ozet.txt"
done
rm -f "$W/test/hayalet-ana.test.mjs"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/hayalet && git commit -q -m "yedek-ana: UD4586 kilit kaldirma hayaleti yeniden uretimi - ham cikti" -m "Co-Authored-By: Claude <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) >> "$D/yedek.log" 2>&1
cat "$D/ozet.txt"
