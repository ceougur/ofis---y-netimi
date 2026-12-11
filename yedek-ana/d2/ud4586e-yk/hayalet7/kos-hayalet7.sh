#!/bin/bash
# hayalet7 (11.12.2026): dk-ud4586e B-2'nin ana oturumca yeniden üretimi — yeni (f7beac70c ağacı) ↔ v2.5.1 gerçek kodu; iki TZ × iki "bugün" (15.02 / 15.03.2027).
# Ağaç: $B/ud4586-yeni-f7beac70c (git worktree, hayalet2–6 ile aynı); test dosyası koşu süresince test/'e kopyalanır, sonra silinir. Ayrıca dk-ud4586e B-1'in sonda2'si (ajanın betiği,
# ana oturumun kopyasında yeniden koşu — ders 16) iki TZ'de.
ANA=/home/user/ofis---y-netimi
B=/root/destek-ortam/ana-yk
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/ud4586e-yk/hayalet7
C=f7beac70c
W=$B/ud4586-yeni-$C
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 TMPDIR=$B/tmp-hayalet7
mkdir -p "$D/kanit" "$TMPDIR" || exit 1
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$C" ] || { echo "ağaç yanlış commit" >> "$D/ozet.txt"; exit 1; }
echo "$(date -u +%H:%M:%S) BAŞLADI commit $C; BEKLENEN.txt zamanı $(stat -c %y "$D/BEKLENEN.txt")" >> "$D/ozet.txt"
cp "$D/hayalet7-ana.test.mjs" "$W/test/hayalet7-ana.test.mjs" || exit 1
for gun in 2027-02-15 2027-03-15; do
  for tz in UTC Europe/Istanbul; do
    n=${tz/Europe\/Istanbul/IST}-$gun
    rm -f "$D/hayalet7-$n.jsonl"
    echo "$(date -u +%H:%M:%S) BAŞLA $n yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$D/ozet.txt"
    ( cd "$W" && TZ=$tz HAYALET_NOW="${gun}T10:00:00+03:00" HAYALET_OUT="$D/hayalet7-$n.jsonl" KANIT_DIR="$D/kanit" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1800 node "$ANA/tools/kanit.mjs" kos hayalet7-$n -- node --test --test-concurrency=1 test/hayalet7-ana.test.mjs ) > "$D/hayalet7-$n.out" 2>&1
    rc=$?
    echo "$(date -u +%H:%M:%S) BİTTİ $n çıkış $rc — $(grep -E '^\[kanit\]' "$D/hayalet7-$n.out" | tail -1 | cut -c1-220)" >> "$D/ozet.txt"
    grep -E '^not ok|^# (tests|pass|fail|cancelled|skipped)' "$D/hayalet7-$n.out" | sed 's/^/    /' >> "$D/ozet.txt"
  done
done
rm -f "$W/test/hayalet7-ana.test.mjs"
# B-1: ajanın sonda2.mjs'i (dk-ud4586e yedek dalı c23b0a515'ten; içerik okundu) ana oturumun kopyasında.
git -C "$ANA" show c23b0a515:docs/kanit/2026-12-11/dk-ud4586e/sonda2.mjs > "$D/sonda2.mjs" || exit 1
for tz in UTC Europe/Istanbul; do
  n=${tz/Europe\/Istanbul/IST}
  echo "$(date -u +%H:%M:%S) BAŞLA sonda2 $n" >> "$D/ozet.txt"
  ( cd "$D" && ROOT="$W" TZ=$tz YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node "$D/sonda2.mjs" ) > "$D/sonda2-$n.jsonl" 2> "$D/sonda2-$n.err"
  echo "$(date -u +%H:%M:%S) BİTTİ sonda2 $n çıkış $? satır $(wc -l < "$D/sonda2-$n.jsonl")" >> "$D/ozet.txt"
done
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/ud4586e-yk/hayalet7 && git commit -q -m "yedek-ana: hayalet7 (dk-ud4586e B-2 / B-1 yeniden uretimi) - ham cikti" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) >> "$D/yedek.log" 2>&1
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ" >> "$D/ozet.txt"
cat "$D/ozet.txt"
