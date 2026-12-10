#!/bin/bash
# 10.12.2026 — S7B1-B yeniden üretim (ana oturum; D BM-S7B1-R). Ağaçlar: s7-d (/root/destek-ortam/ana-yk/s7c-ci = t252-s7-d) ve v2.5.1 (ayrı kopya — ders 23).
ANA=/home/user/ofis---y-netimi
D=/root/destek-ortam/ana-yedek/yedek-ana/d2/s7b1b
S7D=/root/destek-ortam/ana-yk/s7c-ci
V251=/root/destek-ortam/ana-yk/v251-s7b1b
export TMPDIR=/root/destek-ortam/ana-yk/tmp-s7b1b
mkdir -p "$TMPDIR" || exit 1
[ "$(git -C "$S7D" rev-parse --short=9 HEAD)" = "c319431b4" ] || { echo "s7-d ağacı beklenen commit değil"; exit 1; }
if [ ! -d "$V251" ]; then git -C "$ANA" worktree add --detach "$V251" v2.5.1 > /dev/null 2>&1 || exit 1; fi
[ "$(git -C "$V251" rev-parse --short=9 HEAD)" = "$(git -C "$ANA" rev-parse --short=9 'v2.5.1^{commit}')" ] || { echo "v2.5.1 kopyası beklenen commit değil"; exit 1; }
[ -L "$V251/node_modules" ] || ln -s "$ANA/node_modules" "$V251/node_modules" || exit 1
OZ=$D/ozet.txt
echo "$(date -u +%H:%M:%S) BAŞLADI yük $(cut -d' ' -f1-3 /proc/loadavg)" > "$OZ"
for agac in s7d v251; do
  case $agac in s7d) K=$S7D;; v251) K=$V251;; esac
  for tz in UTC Europe/Istanbul; do
    t=${tz//\//-}
    ( cd "$K" && TZ=$tz timeout -k 5 600 node "$D/ters-yeniden.mjs" --kod "$K" --disari "$D/$agac-$t.json" ) > "$D/$agac-$t.out" 2>&1
    echo "$(date -u +%H:%M:%S) $agac $tz çıkış $?" >> "$OZ"
  done
done
cd /root/destek-ortam/ana-yedek && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/s7b1b && git commit -q -m "yedek-ana: S7B1-B yeniden üretim çıktıları (s7-d + v2.5.1, iki TZ)" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done'
echo "$(date -u +%H:%M:%S) BİTTİ" >> "$OZ"
