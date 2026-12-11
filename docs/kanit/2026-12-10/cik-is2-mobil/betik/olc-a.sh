#!/bin/bash
# CIK İŞ 2 ölçüm A — ÖZEL ölçüm kilidi altında çağrılır (flock -x); her koşudan önce 1 dk yük ≤ 2 beklenir (en çok YUKBEKLE sn; aşarsa GEÇERSİZ).
# Çıktı: mobil/olc-a/<ad>.json (mobil-iz.mjs çıktısı) + olc-a.txt (ad, yük, geçerlilik)
S=/tmp/claude-0/s/464153500745/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a3244721946a282a7
O=$S/mobil/${OLC:-olc-a}; mkdir -p "$O" /dev/shm/cik-tmp
yukbekle() {
  local son=$(( $(date +%s) + ${YUKBEKLE:-900} ))
  while :; do
    awk '{exit !($1<=2)}' /proc/loadavg && { echo gecerli; return; }
    [ "$(date +%s)" -ge "$son" ] && { echo GECERSIZ; return; }
    sleep 15
  done
}
kos() { # ad kod tur [ENJ ENJ_MS]
  local ad=$1 kod=$2 tur=$3 enj=$4 ms=$5
  local g; g=$(yukbekle)
  echo "$ad $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg) $g" >> "$S/mobil/${OLC:-olc-a}.txt"
  (cd "$kod" && TMPDIR=/dev/shm/cik-tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KOD="$kod" TUR=$tur ENJ="$enj" ENJ_MS="$ms" \
    timeout -k 5 600 ${ONEK} node --disable-warning=ExperimentalWarning "$S/mobil/mobil-iz.mjs" > "$O/$ad.json" 2> "$O/$ad.err")
  echo "  çıkış $?" >> "$S/mobil/${OLC:-olc-a}.txt"
}
for k in "$@"; do
  case $k in
    simdi) kos simdi "$W" 5 ;;
    mut) kos mut-sirasiz /dev/shm/cik-olc/mob-mut 3 ;;
    eski) kos eski-a3a5f814 /dev/shm/cik-olc/mob-eski 2 ;;
    tek150) kos tek150 "$W" 5 tek 150 ;;
    tek300) kos tek300 "$W" 5 tek 300 ;;
    fsync150) ONEK="env LD_PRELOAD=$S/shim/yavas-fsync.so YAVAS_FSYNC_MS=150" kos fsync150 "$W" 3 ;;
    enj:*) c=${k#enj:}; kos "enj-${c//[^A-Za-z]/_}" "$W" 3 "$c" 150 ;;
  esac
done
echo BITTI >> "$S/mobil/${OLC:-olc-a}.txt"
