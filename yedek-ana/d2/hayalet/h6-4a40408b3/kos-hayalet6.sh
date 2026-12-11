#!/bin/bash
# hayalet6 (11.12 ~12:40 UTC): kilitli kartta formun önerisi + Fazlasını Avans Yaz (yeni ↔ v2.5.1) — hayalet2'den (aynı düzen; denetleyici yok, beklenen BEKLENEN.txt'te koşudan önce). Önceki başlık: 2.5.2 ud4586d — ANA OTURUM: kilit değişince kart (S-UD4586-3 = A, BM-SORU-38) yeniden koşusu (ders 6, 16, 17; BM-SURE-1; 11.12.2026).
# Kullanım: kos-hayalet6.sh <commit (9 hane)> — yeni = o commit'in ağacı (CURRENT), onceki = e8f58a955 (HAYALET_ONCEKI), v2.5.1; eski adayın verisi yeni kodla (goc). İki TZ.
ANA=/home/user/ofis---y-netimi
B=/root/destek-ortam/ana-yk
Y=/root/destek-ortam/ana-yedek
SP=/tmp/claude-0/s/464153500745/scratchpad/hayalet6
C=${1:?commit (9 hane)}
D=$Y/yedek-ana/d2/hayalet/h6-$C
W=$B/hayalet6-$C
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 TMPDIR=$B/tmp-hayalet6 HAYALET_ONCEKI=e8f58a955
mkdir -p "$D/kanit" "$TMPDIR" || exit 1
[ -d "$W" ] || git -C "$ANA" worktree add --detach "$W" "$C" >/dev/null 2>&1 || exit 1
[ "$(git -C "$W" rev-parse --short=9 HEAD)" = "$C" ] || { echo "ağaç yanlış commit" >> "$D/ozet.txt"; exit 1; }
[ -e "$W/node_modules" ] || ln -s "$ANA/node_modules" "$W/node_modules" || exit 1
cp "$SP/hayalet6-ana.test.mjs" "$W/test/hayalet6-ana.test.mjs" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI commit $C; değişen kod (e8f58a955..$C): $(git -C "$ANA" diff --stat e8f58a955 "$C" -- server | tail -1)" >> "$D/ozet.txt"
for tz in UTC Europe/Istanbul; do
  n=${tz/Europe\/Istanbul/IST}
  rm -f "$D/hayalet6-$n.jsonl"
  echo "$(date -u +%H:%M:%S) BAŞLA $n yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$D/ozet.txt"
  ( cd "$W" && TZ=$tz HAYALET_OUT="$D/hayalet6-$n.jsonl" KANIT_DIR="$D/kanit" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1800 node "$ANA/tools/kanit.mjs" kos hayalet6-$n -- node --test --test-concurrency=2 test/hayalet6-ana.test.mjs ) > "$D/hayalet6-$n.out" 2>&1
  rc=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $n çıkış $rc — $(grep -E '^\[kanit\]' "$D/hayalet6-$n.out" | tail -1 | cut -c1-220)" >> "$D/ozet.txt"
  grep -E '^not ok|^# (tests|pass|fail|cancelled|skipped)' "$D/hayalet6-$n.out" | sed 's/^/    /' >> "$D/ozet.txt"
done
rm -f "$W/test/hayalet6-ana.test.mjs"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/hayalet && git commit -q -m "yedek-ana: ud4586d kilit degisince kart yeniden kosusu - ham cikti" -m "Co-Authored-By: Claude <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) >> "$D/yedek.log" 2>&1
cat "$D/ozet.txt"
