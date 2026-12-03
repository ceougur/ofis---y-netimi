#!/bin/bash
# 2.5.2 ana oturum — kesintiye karşı YEDEK (BM-YEDEK-1): not defterindeki SÜREN işlerin kanıt / betik / ham çıktılarını
# claude/ajan-252-ana dalına gönderir (ci.yml 'claude/ajan-**' dallarında CI koşmaz). Yalnız ≤ 2 MB dosyalar; veri tabanı, anahtar,
# node_modules YOK. Ağaç seyrek (yalnız yedek-ana/), diskte (/dev/shm değil). Kullanım: bash ana-yedek.sh <not defteri klasörü>...
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
ANA=/home/user/ofis---y-netimi
AG=$SP/ana-yedek-ag
DAL=claude/ajan-252-ana
if [ ! -e "$AG/.git" ]; then
  git -C "$ANA" worktree add -q --no-checkout -B "$DAL" "$AG" claude/epic-thompson-w0lc2l || exit 1
  git -C "$AG" sparse-checkout set yedek-ana || exit 1
  git -C "$AG" checkout -q || exit 1
fi
for k in "$@"; do
  ad=$(basename "$k")
  [ -e "$k" ] || { echo "YOK: $k"; continue; }
  if [ -f "$k" ]; then mkdir -p "$AG/yedek-ana/_dosya" && cp -p "$k" "$AG/yedek-ana/_dosya/$ad"; continue; fi
  ( cd "$k" && find . -type f -size -2M ! -name '*.db' ! -name '*.sqlite*' ! -name '*-wal' ! -name '*-shm' ! -name '*.pem' ! -name '*.key' ! -name '.env*' ! -path '*/node_modules/*' -print0 ) |
    while IFS= read -r -d '' f; do mkdir -p "$AG/yedek-ana/$ad/$(dirname "$f")" && cp -p "$k/$f" "$AG/yedek-ana/$ad/$f"; done
done
# -f: deponun .gitignore'u *.log'u dışlıyor — ham çıktılar kanıttır, filtre yukarıdaki find'da (veri tabanı / anahtar YOK)
git -C "$AG" add -f yedek-ana || exit 1
if git -C "$AG" diff --cached --quiet; then echo "değişiklik yok"; exit 0; fi
git -C "$AG" -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "2.5.2 ana oturum yedeği $(date -u +%d.%m\ %H:%M) UTC: $*

Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" || exit 1
for i in 1 2 3 4; do git -C "$AG" push -q origin "HEAD:refs/heads/$DAL" && { echo "gönderildi $(git -C "$AG" rev-parse --short HEAD)"; exit 0; }; sleep $((2**i)); done
echo "GÖNDERİLEMEDİ"; exit 2
