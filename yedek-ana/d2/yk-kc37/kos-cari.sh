#!/bin/bash
# 10.12.2026 — ana oturum yeniden koşusu (ders 16): KC-37 cari kâhini bakımı 37 (uç 294b2cc8c) — öz test iki TZ AYRI ve ARDIŞIK (beklenen 17746 / 17746, çıkış 0).
# Ağır parça (11–30 dk) — muhasebe zincirinden AYRI iş (ders 55); kopya muhasebe işinin kurduğu kc37-yeni worktree'si (yoksa kendisi kurar).
ANA=/home/user/ofis---y-netimi
Y=/root/destek-ortam/ana-yedek
D=$Y/yedek-ana/d2/yk-kc37
KD=$D/kanit
K=/dev/shm/ana-yk
export HUKUK_LICENSE_URL=http://127.0.0.1:9
export TMPDIR=/dev/shm/ana-yk-tmp-cari
OZ=$D/ozet-cari.txt
mkdir -p "$KD" "$TMPDIR" "$K" || exit 1

yedekle() {
  ( cd "$Y" && flock -w 300 /root/destek-ortam/yedek-git.lock bash -c 'git add "$1" && git commit -q -m "$2" -m "Co-Authored-By: Claude <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EhegDvmPQ9hx2ibfitm6og" && for i in 1 2 3 4; do git push -q origin HEAD:refs/heads/claude/ajan-252-ana && break; sleep $((2**i)); done' _ yedek-ana/d2/yk-kc37 "yedek-ana: KC-37 cari yeniden koşusu 10.12 — $1" ) >> "$D/yedek-cari.log" 2>&1
}
kos() {
  local c=$1 ad=$2 tz=$3 sn=$4; shift 4
  echo "$(date -u +%H:%M:%S) BAŞLA $ad (TZ=$tz) yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"
  ( cd "$c" && TZ=$tz KANIT_DIR="$KD" timeout -k 5 "$sn" bash /root/destek-ortam/yuk-kilit.sh node "$ANA/tools/kanit.mjs" kos "$ad" -- "$@" ) > "$D/$ad.out" 2>&1
  local r=$?
  echo "$(date -u +%H:%M:%S) BİTTİ $ad çıkış $r" >> "$OZ"
  yedekle "$ad çıkış $r"
}

echo "$(date -u +%H:%M:%S) BAŞLADI; yük $(cat /proc/loadavg); bellek $(free -g | awk 'NR==2{print $7}') GB" > "$OZ"
P=$K/kc37-yeni
[ "$(git -C "$P" rev-parse --short=9 HEAD 2>/dev/null)" = "294b2cc8c" ] || { echo "kc37-yeni kopyası yok / yanlış uç" >> "$OZ"; exit 1; }
for tz in UTC Europe/Istanbul; do
  n=${tz//\//_}
  kos "$P" yk-kc37-cari-oz-$n "$tz" 2700 python3 -I -B test/bagimsiz/cari/oz-test.py
done
echo "$(date -u +%H:%M:%S) HEPSİ BİTTİ; yük $(cat /proc/loadavg)" >> "$OZ"
yedekle "cari bitti"
