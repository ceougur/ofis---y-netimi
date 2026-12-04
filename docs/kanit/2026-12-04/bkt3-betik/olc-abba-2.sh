#!/bin/bash
# BKT-3 hız: ABBA (A = taban, B = yeni), her koşu taze kopya (/dev/shm), yük > 2 ise satır GEÇERSİZ. Ölçüm kilidinin İÇİNDE çağrılır.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad
OUT=$S/bkt3/kanit/2026-12-04/bkt3-hiz-abba-2.log
C=/dev/shm/bkt3-k/olcum-kopya
A=/dev/shm/bkt3-k/eski
B=/home/user/ofis---y-netimi/.claude/worktrees/agent-a4ad9071ed93bd098
export HUKUK_LICENSE_URL=http://127.0.0.1:9
echo "HIZ BKT-3 · nproc $(nproc) · başta $(cat /proc/loadavg) · $(date -u +%H:%M:%S)" > "$OUT"
for side in B A A B; do
  if [ "$side" = A ]; then R=$A; tag=taban; else R=$B; tag=yeni; fi
  rm -rf /dev/shm/bkt3-k/olcum-kopya && cp -a "$S/ana-kabul/temiz-100k" "$C" || exit 1
  sync; l0=$(cut -d' ' -f1 /proc/loadavg)
  echo "=== $tag · başta $(cat /proc/loadavg) $(awk -v l=$l0 'BEGIN{print (l>2)?"· GEÇERSİZ (yük > 2)":""}')" >> "$OUT"
  timeout 900 node --disable-warning=ExperimentalWarning "$S/bkt3/olc-bkt3.mjs" "$R" "$C" "$tag" 7 >> "$OUT" 2>&1; echo "çıkış $? · sonda $(cat /proc/loadavg)" >> "$OUT"
done
rm -rf /dev/shm/bkt3-k/olcum-kopya
echo "bitti $(date -u +%H:%M:%S)" >> "$OUT"
