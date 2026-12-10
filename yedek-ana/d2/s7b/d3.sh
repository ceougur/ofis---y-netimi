#!/bin/bash
# 10.12.2026 — 7. adım komşu İST p00'ın kırmızısı test/devir-d3-gercek-veri.mjs (CI dışı gerçek veri betiği, son değişikliği 27.11 c6257720f; KDV mahsubu ön denetimi 04.12 a84b8eb82 — S-D4A2-1 = A):
#   'ön denetimde DURDURUR yok (kdv-mahsup-yapilmamis)' beklentisi eskimiş mi, yoksa 7. adımın birleşimleri mi bozdu? (ders 6, 38) — aynı betik 7. adımdan ÖNCEKİ çalışma dalında (7d8bf76d5), aynı TZ (İstanbul).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7b
B=/root/destek-ortam/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=$B/tmp-s7b
mkdir -p "$TMPDIR" || exit 1
OZ=$D/ozet-d3.txt
AD=s7b-d3-taban; REV=7d8bf76d5
[ -d "$B/$AD" ] || git -C "$ANA" worktree add --detach "$B/$AD" "$REV" >/dev/null 2>&1 || { echo "worktree kurulamadı" > "$OZ"; exit 1; }
[ "$(git -C "$B/$AD" rev-parse --short=9 HEAD)" = "$REV" ] || { echo "yanlış commit" > "$OZ"; exit 1; }
[ -e "$B/$AD/node_modules" ] || ln -s "$ANA/node_modules" "$B/$AD/node_modules" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI $AD $REV yük $(cut -d' ' -f1-3 /proc/loadavg)" > "$OZ"
( cd "$B/$AD" && TZ=Europe/Istanbul YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 1800 node --disable-warning=ExperimentalWarning --test --test-concurrency=1 test/devir-d3-gercek-veri.mjs ) > "$D/d3-taban-IST.tap" 2>&1
r=$?
echo "$(date -u +%H:%M:%S) çıkış $r; $(grep -E '^# (tests|pass|fail|cancelled|skipped) ' "$D/d3-taban-IST.tap" | tr '\n' ' ')" >> "$OZ"
grep -E '^# not ok|^not ok' "$D/d3-taban-IST.tap" | cut -c1-200 | sed 's/^/    /' >> "$OZ"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/s7b && git commit -q -m "yedek-ana: d3 gerçek veri betiği 7. adım öncesi çalışma dalında" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) > "$D/yedek-d3.log" 2>&1
