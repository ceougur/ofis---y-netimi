#!/bin/bash
# 10.12.2026 — D BM-D3GV-1: d3 gerçek veri betiğinin DOĞRU koşusu (--eski <eski sürüm kopyası>; önceki koşu --eski vermeden yapılmıştı — S-KD-1'in ön koşulu kurulmadı).
# Kullanım: bash d3.sh <eski sürüm etiketi: v2.5.0 | v2.5.1> <TZ: UTC | Europe/Istanbul> [ağaç, varsayılan /root/destek-ortam/ana-yk/s7c] [tohum, varsayılan 7]
# ÖNCEDEN YAZILAN BEKLENEN (D BM-D3GV-1): v2.5.0 → 2 YEŞİL (S-KD-1 carileri 4 / 4), 1 KIRMIZI yalnız KDV yüzünden, 9 ve 19 KIRMIZI (kdv-mahsup-yapilmamis), kalan YEŞİL, sınıf dışı fark 0;
#   v2.5.1 → 1 ve 2 KIRMIZI tasarım gereği (2.5.1 kartı Kayıt Tarihi'nde yazıyor → S-KD-1 çıkmaz), 9 / 19 KDV, kalan YEŞİL. Beklenti dışı her kırmızı / DURDURUR ders 6.
ESKI=$1; TZV=$2; W=${3:-/root/destek-ortam/ana-yk/s7c}; TOHUM=${4:-7}
case "$ESKI" in v2.5.0|v2.5.1) ;; *) echo "eski sürüm v2.5.0 ya da v2.5.1"; exit 2;; esac
case "$TZV" in UTC|Europe/Istanbul) ;; *) echo "TZ UTC ya da Europe/Istanbul"; exit 2;; esac
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/s7c
B=/root/destek-ortam/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=$B/tmp-s7c-d3
mkdir -p "$TMPDIR" || exit 1
AD=$(echo "$TZV" | tr '/' '-')
OZ=$D/ozet-d3-$ESKI-$AD-t$TOHUM.txt
[ -d "$W" ] || { echo "ağaç yok: $W" > "$OZ"; exit 1; }
E=$B/eski-$ESKI
[ -d "$E" ] || git -C "$ANA" worktree add --detach "$E" "$ESKI" >/dev/null 2>&1 || { echo "eski kopya kurulamadı" > "$OZ"; exit 1; }
[ "$(git -C "$E" rev-parse HEAD)" = "$(git -C "$ANA" rev-parse "$ESKI^{commit}")" ] || { echo "eski kopya yanlış commit" > "$OZ"; exit 1; }
[ -e "$E/node_modules" ] || ln -s "$ANA/node_modules" "$E/node_modules" || exit 1
echo "$(date -u +%H:%M:%S) BAŞLADI ağaç $W ($(git -C "$W" rev-parse --short=9 HEAD)) eski $ESKI ($(git -C "$E" rev-parse --short=9 HEAD)) TZ $TZV tohum $TOHUM yük $(cut -d' ' -f1-3 /proc/loadavg)" > "$OZ"
TAP=$D/d3-$ESKI-$AD-t$TOHUM.tap
( cd "$W" && TZ=$TZV YUK_KILIT_BEKLE=3600 bash /root/destek-ortam/yuk-kilit.sh timeout -k 5 2400 node test/devir-d3-gercek-veri.mjs --eski "$E" --tohum "$TOHUM" ) > "$TAP" 2>&1
r=$?
echo "$(date -u +%H:%M:%S) çıkış $r; $(grep -E '^# (tests|pass|fail) ' "$TAP" | tr '\n' ' ')" >> "$OZ"
grep -E '^not ok' "$TAP" | cut -c1-260 | sed 's/^/    /' >> "$OZ"
grep -E 'S-KD-1 iletisi|BEKLENEN FARK|devirsiz eşdeğer|veri klasörü' "$TAP" | cut -c1-300 | sed 's/^/    /' >> "$OZ"
( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add yedek-ana/d2/s7c && git commit -q -m "yedek-ana: d3 gerçek veri doğru koşusu ('"$ESKI $TZV"')" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' ) > "$D/yedek-d3-$ESKI-$AD.log" 2>&1
exit $r
