#!/bin/bash
# CIK İŞ 1 zorla üretim — ÖZEL ölçüm kilidi altında (ders 15 / 52), her koşulun başında 1 dk yük ≤ 2 beklenir (en çok 20 dk; aşarsa koşul GEÇERSİZ işaretlenir).
# kullanım: zorla.sh <sonuç dosyası> <koşu sayısı> <koşul adları...>
S=/tmp/claude-0/s/464153500745/scratchpad
SONUC=$1; N=$2; shift 2
export KOD=${KOD:-/dev/shm/cik-olc/tani}
PRE="--import=file://$S/benzet.mjs"
yukbekle() {
  local son=$(( $(date +%s) + ${YUKBEKLE:-180} ))
  while :; do
    local y; y=$(cut -d' ' -f1 /proc/loadavg)
    if awk -v y="$y" 'BEGIN{exit !(y<=2)}'; then echo "gecerli"; return; fi
    [ "$(date +%s)" -ge "$son" ] && { echo "GECERSIZ"; return; }
    sleep 20
  done
}
kosul() {
  local ad=$1; shift
  local g; g=$(yukbekle)
  for i in $(seq 1 "$N"); do
    local yuk; yuk=$(cut -d' ' -f1-3 /proc/loadavg)
    local hogs=()
    if [ "$ad" = "K2-cpu" ]; then
      for h in 1 2; do taskset -c 3 timeout -k 5 300 sh -c 'while :; do :; done' & hogs+=($!); done
    fi
    local out; out=$(bash "$S/kos.sh" "$ad-$i" "$@" 2>&1)
    for p in "${hogs[@]}"; do kill "$p" 2>/dev/null; wait "$p" 2>/dev/null; done
    local cikis; cikis=$(echo "$out" | sed -n 's/^exit //p' | head -1)
    python3 -I "$S/ozet.py" "$S/runs/$ad-$i" "$ad[$g]" "$i" "$yuk" "$cikis" >> "$SONUC"
  done
}
for k in "$@"; do
  case $k in
    K0-taban) ONEK="" kosul K0-taban ;;
    K1-aski) ONEK="" kosul K1-aski --ariza aski --zaman-asimi 3000 ;;
    K2-cpu) ONEK="taskset -c 3" kosul K2-cpu --ariza aski --zaman-asimi 3000 ;;
    K3-fsync30) ONEK="env LD_PRELOAD=$S/shim/yavas-fsync.so YAVAS_FSYNC_MS=30" kosul K3-fsync30 --ariza aski --zaman-asimi 3000 ;;
    K4-fsync60) ONEK="env LD_PRELOAD=$S/shim/yavas-fsync.so YAVAS_FSYNC_MS=60" kosul K4-fsync60 --ariza aski --zaman-asimi 3000 ;;
    K5-blok) ONEK="env NODE_OPTIONS=$PRE BENZET_BLOK_MS=40 BENZET_BLOK_ARALIK_MS=50" kosul K5-blok --ariza aski --zaman-asimi 3000 ;;
    K6-edm3200) ONEK="env NODE_OPTIONS=$PRE BENZET_SMM_GECIKME_MS=3200 BENZET_SMM_ILK_HARIC=1" kosul K6-edm3200 --ariza aski --zaman-asimi 3000 ;;
    K7-edm1500) ONEK="env NODE_OPTIONS=$PRE BENZET_SMM_GECIKME_MS=1500 BENZET_SMM_ILK_HARIC=1" kosul K7-edm1500 --ariza aski --zaman-asimi 3000 ;;
    K8-tekdurak) ONEK="env NODE_OPTIONS=$PRE BENZET_TEK_DURAK_MS=3000 BENZET_TEK_DURAK_SMM=1" kosul K8-tekdurak --ariza aski --zaman-asimi 3000 ;;
  esac
done
echo BITTI >> "$SONUC"
