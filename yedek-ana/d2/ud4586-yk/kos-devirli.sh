#!/bin/bash
# 2.5.2 UD4586 — ajanin devirli BULGUSUNUN ana oturumca yeniden uretimi (ders 16, 6). Yoklama: ajanin c93072fa0 docs/kanit/2026-12-11/ud4586b-devirli-yoklama.mjs.txt AYNEN.
# Agaclar: yeni = ud4586-yeni-ddd2cab8c (sunucu kodu c93072fa0 ile ayni), eski = ud4586-eski (t252-ud4586-taban). UTC + Istanbul. Beklenen (ajanin kaniti):
#   yeni: B2 ve K2 KIRMIZI (devirli kart 900/300/600, acik 03-01 + 04-01, gecikmis B2 10000 / K2 70000; devirsiz B2 90000/90000/0 gecikmis 70000, K2 90000/60000/30000 gecikmis 100000)
#   eski: B2 KIRMIZI (devirsiz kart kuculur 60000), K2 YESIL (devirli = devirsiz = kart 900/300/600)
ANA=/home/user/ofis---y-netimi; B=/root/destek-ortam/ana-yk; Y=/root/destek-ortam/ana-yedek; D=$Y/yedek-ana/d2/ud4586-yk/devirli
P=/tmp/claude-0/s/464153500745/scratchpad/ud4586-yk/dvr/devirli-yoklama.mjs
export HUKUK_LICENSE_URL=http://127.0.0.1:9 LANG=tr_TR.UTF-8 TMPDIR=$B/tmp-ud4586-devirli
mkdir -p "$D" "$TMPDIR" || exit 1
cp "$P" "$D/devirli-yoklama.mjs.txt" || exit 1
OZ=$D/ozet.txt
for agac in yeni:ud4586-yeni-ddd2cab8c eski:ud4586-eski; do
  ad=${agac%%:*}; k=$B/${agac#*:}
  for tz in UTC Europe/Istanbul; do
    n=${tz/Europe\/Istanbul/IST}
    echo "$(date -u +%H:%M:%S) BASLA $ad $n ($(git -C "$k" rev-parse --short HEAD)) yuk $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
    ( cd "$k" && ROOT="$k" TZ=$tz KANIT_DIR="$D" YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 900 node "$ANA/tools/kanit.mjs" kos ud4586-dvr-$ad-$n -- node --test "$P" ) > "$D/$ad-$n.out" 2>&1
    echo "$(date -u +%H:%M:%S) BITTI $ad $n cikis $?" >> "$OZ"
    grep -E '^(not )?ok |^# (B2|K2) |^# (tests|pass|fail|cancelled|skipped) ' "$D/$ad-$n.out" | cut -c1-700 | sed 's/^/    /' >> "$OZ"
  done
done
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/ud4586-yk/devirli && git commit -q -m "yedek-ana: UD4586 devirli bulgusu ana oturum yeniden uretimi" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' )
