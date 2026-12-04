#!/bin/bash
# Ç6-ÖN HIZ — devam ajanı (04.12): hiz.sh'nin aynısı, yalnız yollar YENİ benzersiz adlarla (/dev/shm/c6ond-*) ve günlükler TUR NUMARALI ADLA (önceki turların üstüne yazılmaz).
# Kilidi ÇAĞIRAN tutar: flock -x -w <sn> <olcum.lock> timeout -k 5 1800 bash hiz2.sh <tur> <çıktı> [tekrar=5] [durumlar]
# ABBA: tek tur taban→yeni, çift tur yeni→taban. Her ölçüm TAZE kopya; her ölçümden hemen önce /proc/loadavg — 1 dk yük > 2 ise en çok 5 dk beklenir, aşılırsa satır GEÇERSİZ.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
B=$S/c6on/betik
P=/dev/shm/c6ond-hiz/hazir
D=/dev/shm/c6ond-hiz/olc
YENI=/home/user/ofis---y-netimi/.claude/worktrees/agent-a7567170125129d9a
TABAN=/dev/shm/c6ond-taban/eski
TUR=${1:?tur}; OUT=${2:?cikti}; TEKRAR=${3:-5}; DURUMLAR=${4:-"kilitsiz fis bulgu1"}
export HUKUK_LICENSE_URL=http://127.0.0.1:9
mkdir -p "$OUT" || exit 1
echo "tur $TUR · başladı $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg) · yeni $(git -C $YENI rev-parse --short=9 HEAD) · taban $(git -C $TABAN rev-parse --short=9 HEAD)"
one() {
  kod=$1; kip=$2
  case $kod in yeni) ROOT=$YENI;; taban) ROOT=$TABAN;; esac
  if [ "$kip" = kilitsiz ]; then KAY=$S/ana-kabul/temiz-100k; else KAY=$P/$kip; fi
  LOG=$OUT/hiz-tur$TUR-$kod-$kip.log
  rm -rf "$D" && mkdir -p "$D" && cp -a "$KAY" "$D/v" || exit 1
  ok=GEÇERLİ
  for i in $(seq 1 30); do
    python3 -I -c "import sys; sys.exit(0 if float(open('/proc/loadavg').read().split()[0]) <= 2 else 1)" && break
    sleep 10
  done
  python3 -I -c "import sys; sys.exit(0 if float(open('/proc/loadavg').read().split()[0]) <= 2 else 1)" || ok=GEÇERSİZ
  echo "=== tur $TUR · $kod · $kip · başta yük $(cut -d' ' -f1-3 /proc/loadavg) · $ok · $(date -u +%H:%M:%S)" >> $LOG
  TZ=UTC timeout -k 10 600 node --disable-warning=ExperimentalWarning --max-old-space-size=6144 $B/olc-c6on.mjs "$ROOT" "$D/v" "$kip" "$TEKRAR" >> $LOG 2>&1
  echo "çıkış $? · sonda yük $(cut -d' ' -f1-3 /proc/loadavg) · $(date -u +%H:%M:%S)" >> $LOG
  rm -rf "$D"
}
if [ $((TUR % 2)) -eq 1 ]; then ORDER="taban yeni"; else ORDER="yeni taban"; fi
for kip in $DURUMLAR; do
  for kod in $ORDER; do one $kod $kip; done
done
echo "tur $TUR bitti $(date -u +%H:%M:%S) · yük $(cut -d' ' -f1-3 /proc/loadavg)"
