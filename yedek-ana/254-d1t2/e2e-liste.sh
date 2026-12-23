#!/bin/bash
# Senaryo listesi: e2e-liste.sh <ağaç> <etiket> <aynı anda> <senaryo…> ; özet dalga1b-tmp/liste-<etiket>.txt
A=$1; E=$2; N=$3; shift 3; OZ=/root/destek-ortam/ana-yk/dalga1b-tmp/liste-$E.txt; echo "$(date -u +%H:%M) BAŞLADI $(git -C "$A" rev-parse --short HEAD) · $# senaryo" >> "$OZ"
for s in "$@"; do
  while [ "$(jobs -rp | wc -l)" -ge "$N" ]; do wait -n; done
  ( SURE=${SURE:-900} ONCELIK=${ONCELIK:-7} YER_BEKLE=7000 bash /root/destek-ortam/ana-yk/e2e-254.sh "$A" "$s" "$E-$s" > "/root/destek-ortam/ana-yk/dalga1b-tmp/$E-$s.kisa" 2>&1
    echo "$(date -u +%H:%M) $s · $(grep -E 'çıkış' "/root/destek-ortam/ana-yk/dalga1b-tmp/$E-$s.kisa" | tail -1) · $(grep -E 'SONUÇ|denetim|geçti,' "/root/destek-ortam/ana-yk/dalga1b-tmp/$E-$s.kisa" | tail -1 | cut -c1-160)" >> "$OZ"
    grep -E '✗' "/root/destek-ortam/ana-yk/dalga1b-tmp/$E-$s.kisa" | cut -c1-260 >> "$OZ" ) &
done; wait; echo "$(date -u +%H:%M) BİTTİ yük $(cut -d' ' -f1-3 /proc/loadavg)" >> "$OZ"; cat "$OZ"
