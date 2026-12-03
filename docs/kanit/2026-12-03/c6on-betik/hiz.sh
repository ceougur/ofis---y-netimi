#!/bin/bash
# Ç6-ÖN HIZ — BİR TUR (≤ 30 dk): özel ölçüm kilidi (flock -x) tur için bir kez; taban / yeni sırası tur numarasıyla (tek: taban→yeni, çift: yeni→taban → ABBA); her ölçüm TAZE kopya
# (/dev/shm), her ölçüm başında yük ≤ 2 beklenir (en çok 5 dk; aşılırsa satır GEÇERSİZ). Çağrı: timeout -k 5 1800 bash hiz.sh <tur no> <çıktı klasörü> [tekrar=5]
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
B=$S/c6on/betik
P=/dev/shm/c6on-hiz/hazir
D=/dev/shm/c6on-hiz/olc
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a57f09e6227608379
TABAN=/dev/shm/c6on-x/eski
TUR=${1:-1}; OUT=$2; TEKRAR=${3:-5}; DURUMLAR=${4:-"kilitsiz fis bulgu1"}
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p "$OUT" || exit 1
# HIZ_KILIT_DIS=1: kilidi çağıran tutar (flock -x -w 3600 <kilit> env HIZ_KILIT_DIS=1 timeout … bash hiz.sh …) — kilit beklemesi 30 dk sınırını yemesin (tur 2 ilk deneme: 24 dk bekleme → sınır).
if [ "$HIZ_KILIT_DIS" != 1 ]; then
  exec 9>$S/olcum.lock
  echo "tur $TUR · kilit bekleniyor $(date -u +%H:%M:%S)"
  flock -x -w 3600 9 || { echo "KİLİT alınamadı"; exit 3; }
fi
echo "tur $TUR · kilit alındı $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · yeni $(git -C $YENI rev-parse --short=9 HEAD) · taban $(git -C $TABAN rev-parse --short=9 HEAD)"
one() {
  kod=$1; kip=$2
  case $kod in yeni) ROOT=$YENI;; taban) ROOT=$TABAN;; esac
  if [ "$kip" = kilitsiz ]; then KAY=$S/ana-kabul/temiz-100k; else KAY=$P/$kip; fi
  rm -rf "$D" && mkdir -p "$D" && cp -a "$KAY" "$D/v" || exit 1
  ok=GEÇERLİ
  for i in $(seq 1 30); do
    python3 -I -c "import sys; sys.exit(0 if float(open('/proc/loadavg').read().split()[0]) <= 2 else 1)" && break
    sleep 10
  done
  python3 -I -c "import sys; sys.exit(0 if float(open('/proc/loadavg').read().split()[0]) <= 2 else 1)" || ok=GEÇERSİZ
  echo "=== tur $TUR · $kod · $kip · başta yük $(cut -d' ' -f1-3 /proc/loadavg) · $ok · $(date -u +%H:%M:%S)" >> $OUT/hiz-$kod-$kip.log
  TZ=UTC timeout -k 10 600 node --disable-warning=ExperimentalWarning --max-old-space-size=6144 $B/olc-c6on.mjs "$ROOT" "$D/v" "$kip" "$TEKRAR" >> $OUT/hiz-$kod-$kip.log 2>&1
  echo "çıkış $? · sonda yük $(cut -d' ' -f1-3 /proc/loadavg) · $(date -u +%H:%M:%S)" >> $OUT/hiz-$kod-$kip.log
  rm -rf "$D"
}
if [ $((TUR % 2)) -eq 1 ]; then ORDER="taban yeni"; else ORDER="yeni taban"; fi
for kip in $DURUMLAR; do
  for kod in $ORDER; do one $kod $kip; done
done
echo "tur $TUR bitti $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg)"
