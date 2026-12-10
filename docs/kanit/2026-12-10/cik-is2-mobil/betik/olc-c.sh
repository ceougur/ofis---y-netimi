#!/bin/bash
# CIK İŞ 2 zorla üretim — ÖZEL ölçüm kilidi altında çağrılır (flock -x; içeride yük sarıcısı KULLANILMAZ — kendi özel kilidimizle kilitlenirdi).
# Her koşudan önce 1 dk yük ≤ 2 beklenir (en çok YUKBEKLE sn; aşarsa GEÇERSİZ). ESKİ = t252-d2-birlesim (süre oranlı test), YENİ = çalışma ağacı (sorgu sayılı test).
S=/tmp/claude-0/s/464153500745/scratchpad
W=/home/user/ofis---y-netimi/.claude/worktrees/agent-a3244721946a282a7
T=$S/mobil/${OLC:-olc-c}.txt
N=${N:-3}
yukbekle() {
  local son=$(( $(date +%s) + ${YUKBEKLE:-900} ))
  while :; do
    awk '{exit !($1<=2)}' /proc/loadavg && { echo gecerli; return; }
    [ "$(date +%s)" -ge "$son" ] && { echo GECERSIZ; return; }
    sleep 15
  done
}
kos() { # ad kod onek...
  local ad=$1 kod=$2; shift 2
  local g; g=$(yukbekle)
  echo "$ad $(date -u +%H:%M:%S) yük $(cut -d' ' -f1-3 /proc/loadavg) $g" >> "$T"
  (cd "$kod" && env "$@" TZ=UTC TMPDIR=/dev/shm/cik-tmp HUKUK_LICENSE_URL=http://127.0.0.1:9 KANIT_DIR=$S/kanit-zorla \
    timeout -k 5 900 node "$W/tools/kanit.mjs" kos "$ad" -- node --disable-warning=ExperimentalWarning --test --test-concurrency=1 \
    "--test-name-pattern=M-H2" test/mobil-ozet-olcek-247.test.mjs > "$S/runs/$ad.log" 2>&1)
  echo "  çıkış $? · $(grep -hE '^    # (en uzun|olay döngüsünün)' "$S/runs/$ad.log" | head -1 | cut -c5-200) · $(grep -ho '\[durak\] [0-9]* [0-9]* duraklama' "$S/runs/$ad.log" | tail -1)" >> "$T"
}
DURAK="NODE_OPTIONS=--import=file://$S/mobil/durak.mjs DURAK_ARALIK_MS=250 DURAK_EN_AZ=150 DURAK_EN_COK=300"
TEK="NODE_OPTIONS=--import=file://$S/mobil/durak.mjs DURAK_GZIP_NO=${GZIP_NO:-14} DURAK_EN_AZ=150 DURAK_EN_COK=300"
FSYNC="LD_PRELOAD=$S/shim/yavas-fsync.so YAVAS_FSYNC_MS=150"
for i in $(seq 1 "$N"); do
  for k in "$@"; do
    case $k in
      eski-durak) kos "cik-z-eski-durak-$i" /dev/shm/cik-olc/eski $DURAK ;;
      yeni-durak) kos "cik-z-yeni-durak-$i" "$W" $DURAK ;;
      eski-fsync) kos "cik-z-eski-fsync-$i" /dev/shm/cik-olc/eski $FSYNC ;;
      yeni-fsync) kos "cik-z-yeni-fsync-$i" "$W" $FSYNC ;;
      eski-tek) kos "cik-z-eski-tek-$i" /dev/shm/cik-olc/eski $TEK ;;
      yeni-tek) kos "cik-z-yeni-tek-$i" "$W" $TEK ;;
      eski-taban) kos "cik-z-eski-taban-$i" /dev/shm/cik-olc/eski A=1 ;;
    esac
  done
done
echo BITTI >> "$T"
