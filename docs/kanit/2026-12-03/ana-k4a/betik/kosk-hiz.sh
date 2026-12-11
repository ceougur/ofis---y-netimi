#!/bin/bash
# KİLİT TUR 4a — ana oturum hız kabul ölçümü (ders 47, 53 (a); ders 52: flock -x, yük yazılır).
# ABBA: taban (814ee339f = /dev/shm/k4a-eski) · yeni (t252-k4a-sinama2 = /dev/shm/sa-k4a) · yeni · taban.
# Her koşu temiz-100k'nın KENDİ taze kopyasında (koşudan sonra yalnız tam yolu silinir). Arada 90 sn dinlenme.
SP=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
D=$SP/k252-k4a
H=$D/hiz
VERI=$SP/ana-kabul/temiz-100k
OLC=/dev/shm/sa-k4a/docs/kanit/2026-12-03/kilit4a-hiz/olc-kilit.mjs
mkdir -p "$H"
[ -f /dev/shm/k4a-eski/test/helpers.mjs ] || { echo "taban ağacında test/helpers.mjs yok" >> "$H/ADIMLAR.txt"; exit 5; }
SIRA=${SIRA:-"taban yeni yeni taban"}; ON=${ON:-}
n=0
for yan in $SIRA; do
  n=$((n + 1))
  if [ $yan = taban ]; then R=/dev/shm/k4a-eski; else R=/dev/shm/sa-k4a; fi
  KOPYA=/dev/shm/k4a-hiz-veri$ON-$n
  rm -rf "$KOPYA" && cp -a "$VERI" "$KOPYA" || { echo "$(date -u +%H:%M) kopya kurulamadı $KOPYA" >> "$H/ADIMLAR.txt"; exit 6; }
  echo "$(date -u +%H:%M) koşu$ON $n $yan başladı · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$H/ADIMLAR.txt"
  ( cd /tmp && TZ=UTC HUKUK_LICENSE_URL=http://127.0.0.1:9 TMPDIR=/dev/shm/k4a-tmp flock -x -w 3600 "$SP/olcum.lock" timeout -k 5 600 node "$OLC" "$R" "$KOPYA" 3 > "$H/hiz$ON-$n-$yan.out" 2>&1 )
  rc=$?
  echo "$(date -u +%H:%M) koşu$ON $n $yan çıkış $rc · yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$H/ADIMLAR.txt"
  rm -rf "$KOPYA"
  [ $n -lt 4 ] && sleep 90
done
echo "$(date -u +%H:%M) BITTI" >> "$H/ADIMLAR.txt"
