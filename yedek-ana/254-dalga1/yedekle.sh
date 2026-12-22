#!/bin/bash
# yedekle.sh <ad> — klasörün düz dosyalarını (md, mjs, sh, out, json, txt; < 300 KB) kendi yedek dalına koyar: claude/ajan-254-hd-<ad>. Çalışma ağacına ve başka dala dokunmaz.
set -u
ad=${1:-}; case "$ad" in tablo|waresim|ekran|operator|devir|devirwa|para|goz-a|goz-b) ;; *) echo "bilinmeyen ad: $ad"; exit 1;; esac
K=/root/destek-ortam/254-hazirlik/dalga1/$ad; G=/root/destek-ortam/ana-yedek
liste=$(for f in "$K"/*.md "$K"/*.mjs "$K"/*.sh "$K"/*.out "$K"/*.json "$K"/*.txt; do [ -f "$f" ] && [ "$(stat -c %s "$f")" -lt 300000 ] && printf '100644 blob %s\t%s\n' "$(git -C $G hash-object -w "$f")" "$(basename "$f")"; done)
[ -n "$liste" ] || { echo "yedeklenecek dosya yok"; exit 1; }
agac=$(printf '%s\n' "$liste" | git -C $G mktree) || exit 1
once=$(git -C $G rev-parse -q --verify "refs/yedek/hd-$ad"); [ -n "$once" ] && [ "$(git -C $G rev-parse "$once^{tree}")" = "$agac" ] && { echo "değişiklik yok"; exit 0; }
c=$(git -C $G commit-tree "$agac" ${once:+-p "$once"} -m "Yedek: 2.5.4 ilk dalga hazırlığı ($ad)" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og") || exit 1
for i in 1 2 3 4; do git -C $G push -q origin "$c:refs/heads/claude/ajan-254-hd-$ad" && { git -C $G update-ref "refs/yedek/hd-$ad" "$c"; echo "yedeklendi: ${c:0:9}"; exit 0; }; sleep $((i*5)); done
echo "GÖNDERİLEMEDİ"; exit 1
